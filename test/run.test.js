import assert from 'node:assert/strict';
import { test } from 'node:test';
import challenges from '../server/challenges.js';
import intros from '../server/intros.js';
import { run } from '../server/run.js';
import { fill, fixCode, friendly, sameOutput, straighten } from '../shared/output.js';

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

const passes = (code, cases, expected) =>
  cases.every((setup, i) => {
    const result = run(`${setup}\n${fixCode(code, setup)}`);
    return !result.error && sameOutput(result.output, expected[i]);
  });

test('marking forgives the usual beginner slips', () => {
  const setup = 'const name = "Anu";';
  const ok = ['Console.log("Hello " + name)', 'console.log("hello, " + name + "!");', 'const name = "Anu";\nconsole.log(“Hello” , name)'];
  for (const code of ok) assert.ok(passes(code, [setup], ['Hello Anu']), code);
  assert.ok(passes('total = 5\nconsole.log(total)', [''], ['5'])); // no "let" needed
  assert.equal(passes('console.log("Bye " + name)', [setup], ['Hello Anu']), false);
  assert.equal(fixCode('console.log("If For")', ''), 'console.log("If For")'); // text is left alone
  assert.match(friendly(run('console.log(nme)').error), /does not know "nme"/);
  assert.match(friendly(run('console.log(').error), /brackets/);
});

test('every task passes with its answers, fails with a wrong word, and cannot be hand-typed', () => {
  for (const { title, topic, cases, starter = '', answers = [], extras = [], hint, ...rest } of challenges) {
    assert.equal(starter.split('___').length - 1, answers.length, `${title}: one answer per blank`);
    const solution = rest.solution ?? fill(starter, answers);
    const outputs = cases.map((setup) => run(`${setup}\n${solution}`));
    assert.ok(outputs.every((o) => !o.error && o.output), title);
    const expected = outputs.map((o) => o.output);
    assert.ok(new Set(expected).size > 1, `${title}: cases need different outputs`);
    answers.forEach((right, blank) => {
      for (const wrong of [...answers, ...extras].filter((w) => w !== right)) {
        const tried = fill(starter, answers.map((a, i) => (i === blank ? wrong : a)));
        assert.equal(passes(tried, cases, expected), false, `${title}: "${wrong}" should not pass in blank ${blank + 1}`);
      }
    });
    assert.ok(intros[topic], `${topic} has no intro`);
    assert.ok(hint, `${title} has no hint`);
  }
});
