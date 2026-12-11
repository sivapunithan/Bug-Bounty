import { getQuickJS, shouldInterruptAfterDeadline } from 'quickjs-emscripten';
import { formatLine, MAX_LINES, tidy } from '../shared/output.js';

// Student code is never run by Node itself. It runs in QuickJS, a separate JavaScript engine
// with no access to files, the network or this program, and with limits on time and memory.
const QuickJS = await getQuickJS();

export function run(code, timeMs = 200) {
  const lines = [];
  let error = null;
  let runtime;
  let vm;
  try {
    runtime = QuickJS.newRuntime();
    runtime.setMemoryLimit(8 * 1024 * 1024);
    runtime.setMaxStackSize(256 * 1024);
    runtime.setInterruptHandler(shouldInterruptAfterDeadline(Date.now() + timeMs));
    vm = runtime.newContext();

    const log = vm.newFunction('log', (...args) => {
      if (lines.length >= MAX_LINES) throw new Error('Too many lines printed');
      lines.push(formatLine(args.map((a) => vm.dump(a))).slice(0, 200));
    });
    const console = vm.newObject();
    vm.setProp(console, 'log', log);
    vm.setProp(vm.global, 'console', console);
    console.dispose();
    log.dispose();

    const result = vm.evalCode(code);
    if (result.error) {
      const { name = 'Error', message = '' } = vm.dump(result.error) ?? {};
      error = message === 'interrupted' ? 'Your code never stops. Check the loop.' : `${name}: ${message}`;
      result.error.dispose();
    } else {
      result.value.dispose();
    }
  } catch {
    error = 'Your code used too much memory or could not run';
  } finally {
    // after a memory overflow the engine can refuse to clean up; it is thrown away either way
    try {
      vm?.dispose();
      runtime?.dispose();
    } catch {}
  }
  return { output: tidy(lines), error };
}
