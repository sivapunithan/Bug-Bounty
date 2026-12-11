// Used by the phone (the Run button) and by the server (marking), so both read code the same way.

// Phone keyboards like to turn " into curly quotes, which JavaScript does not understand.
export const straighten = (code) => code.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");

// How one console.log line is written.
export const formatLine = (values) =>
  values.map((v) => (typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v))).join(' ');

// Spaces at the ends of lines and blank lines at the end do not matter.
export const tidy = (lines) =>
  lines
    .join('\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .replace(/\n+$/, '');

export const MAX_CODE = 2000;
export const MAX_LINES = 100;
