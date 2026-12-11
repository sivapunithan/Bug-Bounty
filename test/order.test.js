import assert from 'node:assert/strict';
import { test } from 'node:test';
import { optionOrder } from '../client/src/order.js';

test('students get different option orders, and each keeps theirs', () => {
  const seen = new Set();
  const firstPlace = [0, 0, 0, 0];
  for (let roll = 1; roll <= 60; roll++) {
    const order = optionOrder(String(roll), 1, 4);
    assert.deepEqual([...order].sort(), [0, 1, 2, 3]);
    assert.deepEqual(optionOrder(String(roll), 1, 4), order);
    seen.add(order.join(''));
    firstPlace[order[0]]++;
  }
  assert.ok(seen.size >= 15, `only ${seen.size} different orders`);
  assert.ok(Math.min(...firstPlace) >= 6, `uneven first option: ${firstPlace}`);
});
