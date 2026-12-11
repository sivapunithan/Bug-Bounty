// The Run button: runs the student's own code on their own phone, off the main screen thread,
// so an endless loop can be stopped. Marking happens again on the server.
import { formatLine, MAX_LINES, tidy } from '../../shared/output.js';

self.onmessage = ({ data: code }) => {
  const lines = [];
  const console = {
    log: (...values) => {
      if (lines.length >= MAX_LINES) throw new Error('Too many lines printed');
      lines.push(formatLine(values).slice(0, 200));
    },
  };
  let error = null;
  try {
    new Function('console', `"use strict";\n${code}`)(console);
  } catch (e) {
    error = `${e.name}: ${e.message}`;
  }
  self.postMessage({ output: tidy(lines), error });
};
