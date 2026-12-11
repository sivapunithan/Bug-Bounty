import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { BLANK, fill, fixCode, friendly, MAX_CODE } from '../shared/output.js';
import { rollPool } from '../shared/rolls.js';
import defaultChallenges from './challenges.js';
import defaultIntros from './intros.js';
import { judge } from './judge.js';
import { run } from './run.js';
import { compressed } from './static.js';

const dist = resolve(process.env.CLIENT_DIST || fileURLToPath(new URL('../client/dist', import.meta.url)));
const MAX_NAME = 20;
const MAX_ROLL = 12;
const POINTS = 10; // for solving a task; failed tries cost nothing
const WAIT_MS = 800;
const BATCH_MS = 250; // joins, drops and submissions arriving together are sent out together // between two submissions from the same student

// Calls "send" at once, then at most once per BATCH_MS however often it is asked.
function batched(send) {
  let timer = null;
  let again = false;
  const open = () => {
    timer = setTimeout(() => {
      timer = null;
      if (!again) return;
      again = false;
      send();
      open();
    }, BATCH_MS);
    timer.unref();
  };
  return () => {
    if (timer) {
      again = true;
      return;
    }
    send();
    open();
  };
}

// The solution is written out, or is the starter with its blanks filled; running it gives the expected output.
const prepare = ({ cases, answers, extras, starter = '', ...challenge }) => {
  const solution = challenge.solution ?? fill(starter, answers);
  return {
    ...challenge,
    starter,
    solution,
    cases: cases.map((setup) => {
    const { output, error } = run(`${setup}\n${fixCode(solution, setup)}`);
    if (error) throw new Error(`The solution for "${challenge.title}" fails: ${error}`);
    return { setup, expected: output };
  }),
  };
};

export function createGame(hostKey, { spinMs = 4_000, challenges = defaultChallenges, intros = defaultIntros } = {}) {
  const app = express();
  app.use(compressed(dist));
  app.use(express.static(dist, { maxAge: '1y', immutable: true, index: false })); // pictures and fonts

  const http = createServer(app);
  const io = new Server(http, { maxHttpBufferSize: 10_000 }); // a student's code is far smaller
  const quiz = challenges.map(prepare);

  // All game state lives in memory. Restarting the server clears it.
  const players = new Map(); // token -> { roll, name, socketId }
  // Every question keeps its own answers, so the host can go back and forward freely.
  // status: ready -> open <-> locked -> revealed
  const rounds = quiz.map(() => ({ status: 'ready', answers: new Map(), elapsed: 0, since: 0, take: 0 }));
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
    const { topic, title, task, cases, starter, hint } = quiz[index];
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
      take: rounds[index].take, // goes up when the host starts the task again
      total: quiz.length,
      topic,
      answered: solvedCount(round),
      // Nothing is sent early, so nobody can read ahead in the browser tools.
      question: round.status === 'ready' ? null : { title, task, hint, starter, setup: cases[0].setup, expected: cases[0].expected },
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
  const tellHost = batched(() => {
    io.to('host').emit('students', students());
    // only the projector shows the count, so phones are not sent it
    if (onQuestion()) io.to('host').emit('progress', { answered: solvedCount(rounds[index]) });
  });
  const broadcast = () => {
    io.emit('state', publicState());
    tellHost();
  };
  const broadcastSoon = batched(broadcast); // for joins and dropped phones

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
    // Clears everyone's answers and times for the task on screen and opens it afresh.
    restart() {
      const { status, take } = rounds[index];
      if (!onQuestion() || status === 'ready') return;
      rounds[index] = { status: 'open', answers: new Map(), elapsed: 0, since: Date.now(), take: take + 1 };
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
      socket.emit('state', publicState()); // the new student sees the game at once
      broadcastSoon(); // everyone else a moment later
    });

    // Students can try as often as they like until it passes. The server runs the code itself:
    // a phone saying "it works" is not trusted. "number" stops a late tap counting for another task.
    on('submit', async ({ code, number }, ack) => {
      const id = socket.data.token;
      const round = rounds[index];
      if (!id || !onQuestion() || round.status !== 'open' || number !== index + 1) return ack({ error: 'This task is not open' });
      if (typeof code !== 'string' || !code.trim()) return ack({ error: 'Write some code first' });
      if (code.length > MAX_CODE) return ack({ error: 'That code is too long' });
      if (code.includes(BLANK)) return ack({ error: 'Fill in every ___ first' });
      const before = round.answers.get(id);
      if (before?.solved) return ack({ passed: true });
      const player = players.get(id);
      if (player.marking || Date.now() - (player.lastTry ?? 0) < WAIT_MS) return ack({ error: 'Wait a second, then submit again' });
      player.lastTry = Date.now();
      player.marking = true;

      const ms = elapsed(round); // the time they pressed Submit, not the time marking finished
      const { passed, shown, error } = await judge(code, quiz[index].cases);
      player.marking = false;
      round.answers.set(id, { code, ms, solved: passed, attempts: (before?.attempts ?? 0) + 1 });

      ack({
        passed,
        error: passed ? null : friendly(error),
        // right for the values they can see, wrong for others: they typed the answer in
        hint: !passed && shown ? 'Almost. Use the variable name instead of typing its value.' : null,
      });
      socket.emit('mine', mine(id));
      // if the host moved on or revealed meanwhile, scores and counts need sending again
      if (round !== rounds[index] || round.status === 'revealed') broadcast();
      else tellHost();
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
        if (ended && ['open', 'lock', 'reveal', 'restart', 'next', 'prev'].includes(name)) return ack({ ok: true });
        const error = action(data);
        ack({ ok: true, error });
        if (['next', 'prev', 'restart'].includes(name)) tellPlayers();
        broadcast();
      });
    }

    socket.on('disconnect', () => {
      const player = players.get(socket.data.token);
      if (player?.socketId === socket.id) {
        player.socketId = null;
        broadcastSoon();
      }
    });
  });

  return { http, io };
}
