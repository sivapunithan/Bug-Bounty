import { parentPort } from 'node:worker_threads';
import { fixCode, sameOutput } from '../shared/output.js';
import { run } from './run.js';

// Marks one submission: every case must print what is expected.
parentPort.on('message', ({ code, cases }) => {
  let first = null;
  let passed = true;
  for (const { setup, expected } of cases) {
    const result = run(`${setup}\n${fixCode(code, setup)}`, 100);
    first ??= result;
    if (result.error || !sameOutput(result.output, expected)) {
      passed = false;
      break;
    }
  }
  // right for the values the student can see, whatever happens with the others
  const shown = first.error === null && sameOutput(first.output, cases[0].expected);
  parentPort.postMessage({ passed, shown, error: first.error });
});
