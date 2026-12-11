import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { io as connect } from 'socket.io-client';
import { createGame } from '../server/game.js';

const KEY = 'test-key';
const questions = [1, 2].map((n) => ({ topic: 't', title: `q${n}`, code: 'x', options: ['right', 'w1', 'w2', 'w3'], answer: 'because' }));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Runs a test against its own game, with helpers to join, answer and look at the state.
async function withGame(options, run) {
  const game = createGame(KEY, { questions, intros: {}, ...options });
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

// The options are shuffled, so find the right one by its text.
const choices = (state) => ({ right: state.question.options.indexOf('right'), wrong: state.question.options.indexOf('w1') });
const score = (state, roll) => state.players.find((p) => p.roll === roll).score;

test('the host opens, locks and reveals; scores count only after the reveal', () =>
  withGame({}, async ({ join, ask, host, state }) => {
    const [a, b, c] = [await join('1'), await join('2'), await join('3')];
    assert.equal((await ask(a, 'answer', { choice: 0, number: 1 })).ok, false); // not opened
    assert.equal((await state()).question, null);

    await host('open');
    const { right, wrong } = choices(await state());
    assert.equal((await ask(a, 'answer', { choice: right, number: 1 })).ok, true);
    assert.equal((await ask(a, 'answer', { choice: wrong, number: 1 })).ok, false); // one try
    await ask(b, 'answer', { choice: wrong, number: 1 });
    await ask(c, 'answer', { choice: right, number: 1 });

    // everyone has answered, but nothing happens until the host acts
    let now = await state();
    assert.equal(now.phase, 'open');
    assert.equal(now.results, null);
    await host('reveal'); // has to be locked first
    assert.equal((await state()).phase, 'open');

    await host('lock');
    now = await state();
    assert.equal(now.phase, 'locked');
    assert.equal(now.results, null);
    assert.equal(score(now, '1'), 0);

    await host('reveal');
    now = await state();
    assert.equal(now.phase, 'revealed');
    assert.deepEqual([score(now, '1'), score(now, '2'), score(now, '3')], [10, 0, 10]);
    assert.equal(now.results.correct, right);
    assert.deepEqual(now.results.quickest.map((p) => p.roll), ['1', '3']); // right answers only, quickest first

    await host('open'); // a revealed question stays closed
    assert.equal((await state()).phase, 'revealed');
  }));

test('time spent locked is not counted, and going back keeps everything', () =>
  withGame({}, async ({ join, client, ask, host, state }) => {
    const a = await join('1');
    const b = await join('2');
    await host('open');
    const { right } = choices(await state());
    await ask(a, 'answer', { choice: right, number: 1 });
    await host('lock');
    assert.equal((await ask(b, 'answer', { choice: right, number: 1 })).ok, false);
    await sleep(400);
    await host('open'); // unlock
    await ask(b, 'answer', { choice: right, number: 1 });

    await host('next'); // leaving locks the question
    assert.equal((await state()).number, 2);
    await host('prev');
    let now = await state();
    assert.equal(now.number, 1);
    assert.equal(now.phase, 'locked');
    assert.equal(now.answered, 2);

    await host('reveal');
    await host('next');
    await host('prev');
    now = await state();
    assert.equal(score(now, '2'), 10); // not counted twice
    assert.ok(now.players.find((p) => p.roll === '2').timeMs < 350);

    // a student who rejoins is told their answer
    a.close();
    await sleep(30);
    const again = await client();
    const mine = once(again, 'mine', { signal: AbortSignal.timeout(2000) });
    await ask(again, 'join', { name: 'P1', roll: '1' });
    assert.equal((await mine)[0].choice, right);
  }));

test('only the host gets the student list; actions need the key; junk is ignored', () =>
  withGame({}, async ({ join, client, ask, host, state }) => {
    const a = await join('1');
    await join('2');
    for (const action of ['open', 'lock', 'reveal', 'next', 'prev', 'spin']) assert.equal((await host(action, 'guess')).ok, false);
    assert.equal((await state()).phase, 'ready');

    const trainer = await client();
    const intruder = await client();
    let leaked = false;
    intruder.on('students', () => (leaked = true));
    let list = [];
    trainer.on('students', (rows) => (list = rows));
    await ask(intruder, 'host:login', { key: 'guess' });
    await ask(trainer, 'host:login', { key: KEY });

    await host('open');
    await ask(a, 'answer', { choice: 0, number: 1 });
    await sleep(30);
    assert.equal(leaked, false);
    assert.deepEqual(list.map((s) => [s.roll, s.ms === null, s.right]), [['1', false, null], ['2', true, null]]);

    for (const choice of [-1, 4, '0', null]) assert.equal((await ask(a, 'answer', { choice, number: 1 })).ok, false);
    assert.equal((await ask(a, 'answer', { choice: 0, number: 2 })).ok, false); // wrong question
    assert.equal((await ask(await client(), 'join', { name: 'x', roll: ' 1 ' })).error, 'That roll number has already joined');
    assert.ok((await ask(await client(), 'join', null)).error);

    await host('prev'); // back to the front screen, and no further
    await host('prev');
    assert.equal((await state()).slide, 'welcome');
    await host('next');
    await host('next');
    await host('next'); // nothing after the last
    assert.equal((await state()).number, 2);
  }));

test('only the host can publish the results; nothing changes after that until resumed', () =>
  withGame({}, async ({ join, ask, host, state }) => {
    const a = await join('1');
    await host('open');
    const { right } = choices(await state());
    await ask(a, 'answer', { choice: right, number: 1 });

    assert.equal((await host('finish', 'guess')).ok, false);
    await host('finish');
    let now = await state();
    assert.equal(now.ended, true);
    assert.equal(now.unrevealed, 1);
    assert.equal(score(now, '1'), 0); // never revealed, so it does not count

    for (const action of ['open', 'reveal', 'next']) await host(action);
    now = await state();
    assert.deepEqual([now.number, now.phase], [1, 'locked']);

    await host('resume');
    await host('reveal');
    await host('finish');
    now = await state();
    assert.equal(score(now, '1'), 10);
    assert.equal(now.unrevealed, 0);
  }));

test('each topic starts with its intro, where nothing can be opened or answered', () => {
  const two = ['loops', 'loops', 'arrays'].map((topic, i) => ({ ...questions[0], topic, title: `q${i}` }));
  const intros = { loops: { line: 'repeat', code: 'x', points: [] } };
  return withGame({ questions: two, intros }, async ({ join, ask, host, state }) => {
    const a = await join('1');
    let now = await state();
    assert.deepEqual([now.slide, now.intro.topic, now.question], ['intro', 'loops', null]);
    await host('open');
    assert.equal((await state()).phase, 'ready');
    assert.equal((await ask(a, 'answer', { choice: 0, number: 1 })).ok, false);

    // intro, two loop questions, then a topic with no intro goes straight to its question
    const seen = [];
    for (let i = 0; i < 3; i++) {
      await host('next');
      now = await state();
      seen.push([now.slide, now.number]);
    }
    assert.deepEqual(seen, [['question', 1], ['question', 2], ['question', 3]]);
  });
});
