import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { MAX_CODE, straighten } from '../shared/output.js';
import { rollPool } from '../shared/rolls.js';
import defaultChallenges from './challenges.js';
import defaultIntros from './intros.js';
import { run } from './run.js';

const dist = resolve(process.env.CLIENT_DIST || fileURLToPath(new URL('../client/dist', import.meta.url)));
const MAX_NAME = 20;
const MAX_ROLL = 12;
const POINTS = 10; // for solving a task; failed tries cost nothing
const WAIT_MS = 1500; // between two submissions from the same student

// "use strict" matches the Run button on the phone.
const mark = (code, setup) => run(`"use strict";\n${setup}\n${code}`);

// Work out what each case should print by running the solution.
const prepare = ({ cases, solution, ...challenge }) => ({
  ...challenge,
  solution,
  cases: cases.map((setup) => {
    const { output, error } = mark(solution, setup);
    if (error) throw new Error(`The solution for "${challenge.title}" fails: ${error}`);
    return { setup, expected: output };
  }),
});

export function createGame(hostKey, { spinMs = 4_000, challenges = defaultChallenges, intros = defaultIntros } = {}) {
  const app = express();
  app.use(express.static(dist));
  app.get('/host', (req, res) => res.sendFile('index.html', { root: dist }));

  const http = createServer(app);
  const io = new Server(http);
  const quiz = challenges.map(prepare);

  // All game state lives in memory. Restarting the server clears it.
  const players = new Map(); // token -> { roll, name, socketId }
  // Every question keeps its own answers, so the host can go back and forward freely.
  // status: ready -> open <-> locked -> revealed
  const rounds = quiz.map(() => ({ status: 'ready', answers: new Map(), elapsed: 0, since: 0 }));
  // What the host steps through: the front screen, then each topic's intro followed by its questions.
  const slides = [{ type: 'welcome', q: 0 }];
  quiz.forEach(({ topic }, q) => {
    if (intros[topic] && quiz[q - 1]?.topic !== topic) slides.push({ type: 'intro', q });
    slides.push({ type: 'question', q });
  });
  let position = 0;
  let index = 0; // the question on screen, or the next one while on the front screen or an intro
  const onQuestion = () => slides[position].type === 'question';
  let ended = false; // true once the host publishes the final results
  const picked = []; // roll numbers already chosen, oldest first
  let spin = null; // { id, roll, pool, endsAt }

  // How long the question has been open. Time spent locked is not counted against anyone.
  const elapsed = (round) => round.elapsed + (round.status === 'open' ? Date.now() - round.since : 0);
  const spinLeft = () => (spin ? Math.max(0, spin.endsAt - Date.now()) : 0);

  // Worked out from the revealed tasks each time, so nothing can be counted twice.
  const totals = (id) => {
    let score = 0;
    let timeMs = 0;
    for (const { status, answers } of rounds) {
      const answer = answers.get(id);
      if (status !== 'revealed' || !answer?.solved) continue;
      score += POINTS;
      timeMs += answer.ms;
    }
    return { score, timeMs };
  };

  const solvedCount = (round) => [...round.answers.values()].filter((a) => a.solved).length;

  const results = () => {
    const { solution, cases } = quiz[index];
    const quickest = [];
    for (const [id, { solved, ms }] of rounds[index].answers) {
      if (!solved) continue;
      const { name, roll } = players.get(id);
      quickest.push({ name, roll, ms });
    }
    return {
      solution,
      output: cases[0].expected,
      solved: quickest.length,
      tried: rounds[index].answers.size,
      quickest: quickest.sort((a, b) => a.ms - b.ms).slice(0, 5),
    };
  };

  const publicState = () => {
    const { topic, title, task, cases } = quiz[index];
    const { type } = slides[position];
    // the front screen and intros have nothing open, answered or revealed
    const round = onQuestion() ? rounds[index] : { status: 'ready', answers: new Map(), elapsed: 0 };
    return {
      slide: type,
      intro: type === 'intro' ? { topic, ...intros[topic] } : null,
      players: [...players].map(([id, { roll, name, socketId }]) => ({ roll, name, ...totals(id), online: socketId !== null })),
      phase: round.status,
      ended,
      // solved but never revealed, so they would not count towards the final results
      unrevealed: rounds.filter((r) => r.status !== 'revealed' && solvedCount(r) > 0).length,
      elapsedMs: elapsed(round),
      number: index + 1,
      total: quiz.length,
      topic,
      answered: solvedCount(round),
      // Nothing is sent early, so nobody can read ahead in the browser tools.
      question: round.status === 'ready' ? null : { title, task, setup: cases[0].setup, expected: cases[0].expected },
      results: round.status === 'revealed' ? results() : null,
      picked,
      spin: spin && { id: spin.id, roll: spin.roll, pool: spin.pool, msLeft: spinLeft() },
    };
  };

  // Who has solved it, how fast, and their last code. Only sockets that gave the host key receive this.
  const students = () => {
    const { answers } = onQuestion() ? rounds[index] : { answers: new Map() };
    return [...players].map(([id, { roll, name, socketId }]) => {
      const answer = answers.get(id);
      return {
        roll,
        name,
        online: socketId !== null,
        ms: answer?.solved ? answer.ms : null,
        attempts: answer?.attempts ?? 0,
        code: answer?.code ?? '',
        ...totals(id),
      };
    });
  };
  const tellHost = () => io.to('host').emit('students', students());
  const broadcast = () => {
    io.emit('state', publicState());
    tellHost();
  };

  // This player's work on the task on screen.
  const mine = (id) => {
    const answer = onQuestion() ? rounds[index].answers.get(id) : null;
    return { number: index + 1, solved: answer?.solved ?? false, ms: answer?.solved ? answer.ms : null, code: answer?.code ?? null };
  };
  const tellPlayers = () => {
    for (const [id, { socketId }] of players) if (socketId) io.to(socketId).emit('mine', mine(id));
  };

  const lock = () => {
    const round = rounds[index];
    if (!onQuestion() || round.status !== 'open') return;
    round.elapsed = elapsed(round);
    round.status = 'locked';
  };
  const move = (step) => {
    const to = position + step;
    if (to < 0 || to >= slides.length) return;
    lock(); // leaving an open question locks it; the host can unlock it on return
    position = to;
    index = slides[to].q;
  };

  const hostActions = {
    open() {
      const round = rounds[index];
      if (!onQuestion() || (round.status !== 'ready' && round.status !== 'locked')) return; // revealed stays closed
      round.status = 'open';
      round.since = Date.now();
    },
    lock,
    reveal() {
      const round = rounds[index];
      if (!onQuestion() || round.status !== 'locked') return;
      round.status = 'revealed';
      io.emit('results', { right: results().solved });
    },
    next: () => move(1),
    prev: () => move(-1),
    finish() {
      if (ended) return;
      lock();
      ended = true;
      io.emit('finished');
    },
    resume() {
      ended = false; // in case End quiz was pressed by mistake
    },
    // The server picks the number; the wheel on screen only acts it out.
    spin(data) {
      if (spinLeft() > 0) return 'The wheel is still spinning';
      const pool = rollPool(data, picked);
      if (!pool) return 'Check the From and To numbers';
      if (pool.length === 0) return 'Everyone has been picked. Press Reset picks.';
      const roll = pool[randomInt(pool.length)];
      picked.push(roll);
      spin = { id: randomBytes(4).toString('hex'), roll, pool, endsAt: Date.now() + spinMs };
    },
    resetPicks() {
      picked.length = 0;
      spin = null;
    },
  };

  const isHostKey = (key) => {
    const a = Buffer.from(String(key));
    const b = Buffer.from(hostKey);
    return a.length === b.length && timingSafeEqual(a, b);
  };

  io.on('connection', (socket) => {
    socket.emit('state', publicState());

    // Every handler tolerates junk input, so a curious student can't crash the server.
    const on = (event, handler) =>
      socket.on(event, (data, ack) => handler(data ?? {}, typeof ack === 'function' ? ack : () => {}));

    on('join', ({ name, roll, token }, ack) => {
      const clean = String(name ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_NAME);
      const rollNo = String(roll ?? '').replace(/\s+/g, '').toUpperCase().slice(0, MAX_ROLL);
      if (!clean) return ack({ error: 'Type your name' });
      if (!rollNo) return ack({ error: 'Type your roll number' });
      if (socket.data.token) return ack({ error: 'This phone already joined' });

      let id = players.get(token)?.roll === rollNo ? token : null;
      if (!id) {
        const same = [...players].find(([, p]) => p.roll === rollNo);
        if (same?.[1].socketId) return ack({ error: 'That roll number has already joined' });
        // A disconnected player can get back in with their roll number (closed tab, flat battery).
        id = same ? same[0] : randomBytes(8).toString('hex');
      }

      const player = players.get(id) ?? { roll: rollNo, name: clean, socketId: null };
      player.socketId = socket.id;
      players.set(id, player);
      socket.data.token = id;
      ack({ token: id, name: player.name, roll: player.roll });
      socket.emit('mine', mine(id));
      broadcast();
    });

    // Students can try as often as they like until it passes. The server runs the code itself:
    // a phone saying "it works" is not trusted. "number" stops a late tap counting for another task.
    on('submit', ({ code, number }, ack) => {
      const id = socket.data.token;
      const round = rounds[index];
      if (!id || !onQuestion() || round.status !== 'open' || number !== index + 1) return ack({ error: 'This task is not open' });
      if (typeof code !== 'string' || !code.trim()) return ack({ error: 'Write some code first' });
      if (code.length > MAX_CODE) return ack({ error: 'That code is too long' });
      const before = round.answers.get(id);
      if (before?.solved) return ack({ passed: true });
      const player = players.get(id);
      if (Date.now() - (player.lastTry ?? 0) < WAIT_MS) return ack({ error: 'Wait a second, then submit again' });
      player.lastTry = Date.now();

      const ms = elapsed(round); // the time they pressed Submit, not the time marking finished
      const clean = straighten(code);
      let first = null;
      let passed = true;
      for (const { setup, expected } of quiz[index].cases) {
        const result = mark(clean, setup);
        first ??= result;
        if (result.error || result.output !== expected) {
          passed = false;
          break;
        }
      }
      round.answers.set(id, { code, ms, solved: passed, attempts: (before?.attempts ?? 0) + 1 });

      const shown = first.error === null && first.output === quiz[index].cases[0].expected;
      ack({
        passed,
        error: passed ? null : first.error,
        // right for the values they can see, wrong for others: they typed the answer in
        hint: !passed && shown ? 'It works for these values only. Use the variables, not typed numbers or words.' : null,
      });
      socket.emit('mine', mine(id));
      io.emit('progress', { answered: solvedCount(round) });
      tellHost();
    });

    on('host:login', ({ key }, ack) => {
      const ok = isHostKey(key);
      ack({ ok });
      if (!ok) return;
      socket.join('host');
      socket.emit('students', students());
    });

    for (const [name, action] of Object.entries(hostActions)) {
      on(`host:${name}`, (data, ack) => {
        if (!isHostKey(data.key)) return ack({ ok: false });
        // once the results are published, only "resume" and the roll wheel still work
        if (ended && ['open', 'lock', 'reveal', 'next', 'prev'].includes(name)) return ack({ ok: true });
        const error = action(data);
        ack({ ok: true, error });
        if (['next', 'prev'].includes(name)) tellPlayers();
        broadcast();
      });
    }

    socket.on('disconnect', () => {
      const player = players.get(socket.data.token);
      if (player?.socketId === socket.id) {
        player.socketId = null;
        broadcast();
      }
    });
  });

  return { http, io };
}
