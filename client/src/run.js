export function runCode(code, timeMs = 2000) {
  return new Promise((resolve) => {
    const worker = new Worker(new URL('./run.worker.js', import.meta.url), { type: 'module' });
    const done = (result) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(result);
    };
    const timer = setTimeout(() => done({ output: '', error: 'Your code never stops. Check the loop.' }), timeMs);
    worker.onmessage = ({ data }) => done(data);
    worker.onerror = () => done({ output: '', error: 'The code could not run' });
    worker.postMessage(code);
  });
}
