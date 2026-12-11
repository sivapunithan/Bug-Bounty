import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';

// Student code is marked on separate threads, so an endless loop never freezes the game for the class.
const SIZE = Math.max(2, Math.min(4, availableParallelism() - 1));
const queue = [];
const idle = [];

function next() {
  while (queue.length && idle.length) {
    const worker = idle.pop();
    worker.job = queue.shift();
    worker.postMessage(worker.job.data);
  }
}

function start() {
  const worker = new Worker(new URL('./judge.worker.js', import.meta.url));
  const finish = (result) => {
    worker.job?.resolve(result);
    worker.job = null;
  };
  worker.on('message', (result) => {
    finish(result);
    idle.push(worker);
    next();
  });
  worker.on('error', () => {});
  // if one ever dies, answer its student and replace it
  worker.on('exit', () => {
    finish({ passed: false, shown: false, error: 'Your code could not run' });
    if (idle.includes(worker)) idle.splice(idle.indexOf(worker), 1);
    start();
    next();
  });
  worker.unref();
  idle.push(worker);
}

for (let i = 0; i < SIZE; i++) start();

export const judge = (code, cases) =>
  new Promise((resolve) => {
    queue.push({ data: { code, cases }, resolve });
    next();
  });
