import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { io as connect } from 'socket.io-client';
import { createGame } from '../server/game.js';
import { rollPool } from '../shared/rolls.js';

const KEY = 'test-key';

test('the range skips absent and picked numbers, and rejects bad input', () => {
  assert.deepEqual(rollPool({ from: '1', to: '8', absent: '2, 4-6 x' }, [8]), [1, 3, 7]);
  for (const bad of [{}, { from: 5, to: 1 }, { from: 1, to: 100000 }, { from: 'a', to: 3 }]) {
    assert.equal(rollPool(bad, []), null);
  }
});

test('the server picks each present number once, and only for the host', async () => {
  const game = createGame(KEY, { spinMs: 0 });
  game.http.listen(0);
  await once(game.http, 'listening');
  const c = connect(`http://localhost:${game.http.address().port}`, { transports: ['websocket'] });
  let state;
  c.on('state', (s) => (state = s));
  const ask = (action, data) => c.timeout(1000).emitWithAck(`host:${action}`, data);
  const spin = () => ask('spin', { key: KEY, from: 1, to: 5, absent: '3' });
  // The state is broadcast just after the reply, so give it a moment.
  const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

  try {
    await once(c, 'connect');
    assert.equal((await ask('spin', { key: 'guess', from: 1, to: 5 })).ok, false);

    for (let i = 0; i < 4; i++) assert.equal((await spin()).error, undefined);
    await settle();
    assert.deepEqual([...state.picked].sort(), [1, 2, 4, 5]);
    assert.equal(state.spin.roll, state.picked.at(-1));
    assert.match((await spin()).error, /Everyone/);

    await ask('resetPicks', { key: KEY });
    await settle();
    assert.deepEqual(state.picked, []);
    assert.equal(state.spin, null);
  } finally {
    c.close();
    game.io.close();
  }
});
