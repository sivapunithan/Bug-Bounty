import assert from 'node:assert/strict';
import { test } from 'node:test';
import challenges from '../server/challenges.js';
import intros from '../server/intros.js';
import { run } from '../server/run.js';
import { straighten } from '../shared/output.js';

test('student code cannot reach the server, and cannot run for ever or use up memory', () => {
  assert.equal(run('console.log(typeof process, typeof require, typeof fetch, typeof globalThis.Buffer)').output, 'undefined undefined undefined undefined');
  assert.ok(run('console.log(console.log.constructor("return process")())').error);
  assert.match(run('while (true) {}').error, /never stops/);
  assert.match(run('for (;;) console.log(1)').error, /Too many lines|never stops/);
  assert.ok(run('let s = "x"; for (;;) s += s;').error);
  assert.ok(run('const a = []; for (;;) a.push(new Array(10000).fill(1));').error);
  assert.ok(run('function f() { f(); } f();').error);
  assert.equal(run('console.log(2 + 3)').output, '5'); // still working afterwards
});

test('printing and phone quotes are handled', () => {
  assert.equal(run('console.log("a", 1, true, [1, 2]); console.log("b  ");').output, 'a 1 true [1,2]\nb');
  assert.equal(run(straighten('console.log(“Hi”, ‘there’)')).output, 'Hi there');
});

test('every solution passes its own cases, and the cases cannot all be hand-typed', () => {
  for (const { title, topic, cases, solution } of challenges) {
    const outputs = cases.map((setup) => run(`"use strict";\n${setup}\n${solution}`));
    assert.ok(outputs.every((o) => !o.error && o.output), title);
    assert.ok(new Set(outputs.map((o) => o.output)).size > 1, `${title}: cases need different outputs`);
    assert.ok(intros[topic], `${topic} has no intro`);
  }
});
