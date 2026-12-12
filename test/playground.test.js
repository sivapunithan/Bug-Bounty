import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { io as connect } from 'socket.io-client';
import { createGame } from '../server/game.js';

const KEY = 'test-key';
const challenges = [1, 2].map((n) => ({ topic: 't', title: `c${n}`, task: 'double n', cases: ['const n = 4;', 'const n = 9;'], starter: 'console.log(___);', answers: ['n * 2'] }));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Runs a test against its own game, with helpers to join, submit and look at the state.
async function withGame(options, run) {
  const game = createGame(KEY, { challenges, intros: {}, ...options });
  game.http.listen(0);
  await once(game.http, 'listening');
  const url = `http://localhost:${game.http.address().port}`;
  const clients = [];
  const client = async () => {
    const c = connect(url, { transports: ['websocket'] });
    clients.push(c);
    await once(c, 'connect');
    return c;
  };
  const ask = (c, event, data) => c.timeout(1000).emitWithAck(event, data);
  const api = {
    client,
    ask,
    // A new connection is sent the current state at once.
    async state() {
      await sleep(20);
      const c = connect(url, { transports: ['websocket'] });
      clients.push(c);
      return (await once(c, 'state', { signal: AbortSignal.timeout(2000) }))[0];
    },
    async join(roll) {
      const c = await client();
      await ask(c, 'join', { name: `P${roll}`, roll });
      return c;
    },
    host: (action, key = KEY) => client().then((c) => ask(c, `host:${action}`, { key })),
  };
  try {
    await api.host('next'); // leave the front screen
    await run(api);
  } finally {
    clients.forEach((c) => c.close());
    game.io.close();
  }
}

const score = (state, roll) => state.players.find((p) => p.roll === roll).score;
const RIGHT = 'console.log(n * 2);';

test('the server runs the code itself; only code that works for the secret values passes', () =>
  withGame({}, async ({ join, ask, host, state }) => {
    const [a, b, c] = [await join('1'), await join('2'), await join('3')];
    assert.ok((await ask(a, 'submit', { code: RIGHT, number: 1 })).error); // not opened
    await host('open');
    let now = await state();
    assert.equal(now.question.expected, '8');
    assert.equal(JSON.stringify(now).includes('console.log(n * 2)'), false); // the filled-in solution is not sent early
    assert.equal(JSON.stringify(now).includes('const n = 9'), false); // nor are the secret values

    assert.equal((await ask(a, 'submit', { code: RIGHT, number: 1 })).passed, true);
    const typed = await ask(b, 'submit', { code: 'console.log(8);', number: 1 });
    assert.equal(typed.passed, false);
    assert.match(typed.hint, /variable name/);
    assert.match((await ask(c, 'submit', { code: 'while (true) {}', number: 1 })).error, /never stops/);
    assert.match((await ask(b, 'submit', { code: 'console.log(___);', number: 1 })).error, /Fill in every/);
    assert.match((await ask(c, 'submit', { code: RIGHT, number: 1 })).error, /Wait a second/);
    assert.equal((await state()).answered, 1);

    await sleep(1600);
    assert.equal((await ask(b, 'submit', { code: 'console.log(n + n);', number: 1 })).passed, true); // try again

    assert.equal(score(await state(), '1'), 0); // still open: not counted yet
    await host('lock');
    assert.equal(score(await state(), '1'), 10); // locked tasks count even if never revealed
    await host('reveal');
    now = await state();
    assert.deepEqual([score(now, '1'), score(now, '2'), score(now, '3')], [10, 10, 0]);
    assert.equal(now.results.solution, RIGHT);
    assert.deepEqual([now.results.solved, now.results.tried], [2, 3]);
    assert.deepEqual(now.results.quickest.map((p) => p.roll), ['1', '2']);
  }));

test('only the host sees students and their code, and only the host can act', () =>
  withGame({}, async ({ join, client, ask, host, state }) => {
    const a = await join('1');
    await join('2');
    for (const action of ['open', 'lock', 'reveal', 'next', 'prev', 'finish']) assert.equal((await host(action, 'guess')).ok, false);

    const trainer = await client();
    const intruder = await client();
    let leaked = false;
    intruder.on('students', () => (leaked = true));
    let list = [];
    trainer.on('students', (rows) => (list = rows));
    await ask(intruder, 'host:login', { key: 'guess' });
    await ask(trainer, 'host:login', { key: KEY });

    await host('open');
    for (const code of [null, 5, '', 'x'.repeat(5000)]) assert.ok((await ask(a, 'submit', { code, number: 1 })).error);
    assert.ok((await ask(a, 'submit', { code: RIGHT, number: 2 })).error); // another task
    await ask(a, 'submit', { code: 'console.log(1)', number: 1 });
    await sleep(350);
    assert.equal(leaked, false);
    assert.deepEqual(list.map((s) => [s.roll, s.attempts, s.ms, s.code]), [['1', 1, null, 'console.log(1)'], ['2', 0, null, '']]);

    // moving away and back keeps the work
    await host('next');
    await host('prev');
    const again = await client();
    a.close();
    await sleep(30);
    const mine = once(again, 'mine', { signal: AbortSignal.timeout(2000) });
    await ask(again, 'join', { name: 'P1', roll: '1' });
    assert.equal((await mine)[0].code, 'console.log(1)');

    await host('finish');
    assert.equal((await state()).ended, true);
  }));

test('only the host can start a task again, which clears answers, times and scores for it', () =>
  withGame({}, async ({ join, ask, host, state }) => {
    const a = await join('1');
    await host('open');
    await ask(a, 'submit', { code: RIGHT, number: 1 });
    await host('lock');
    await host('reveal');
    assert.equal(score(await state(), '1'), 10);
    assert.equal((await host('restart', 'guess')).ok, false);

    const mine = once(a, 'mine', { signal: AbortSignal.timeout(2000) });
    await host('restart');
    assert.deepEqual([(await mine)[0].solved, (await state()).phase], [false, 'open']);
    const now = await state();
    assert.deepEqual([now.take, now.answered, score(now, '1'), now.results], [1, 0, 0, null]);
    await sleep(900);
    assert.equal((await ask(a, 'submit', { code: RIGHT, number: 1 })).passed, true);
  }));
