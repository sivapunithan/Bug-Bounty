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

export const BLANK = '___';
export const fill = (starter, words) => words.reduce((code, word) => code.replace(BLANK, () => word), starter);

// Marking is forgiving: capital letters, extra spaces, commas and full stops do not matter.
const loose = (text) =>
  text
    .toLowerCase()
    .replace(/[,;:!?'"]/g, ' ')
    .replace(/\.(?=\s|$)/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .join(' ');
export const sameOutput = (a, b) => loose(a) === loose(b);

// Strings and comments, which must be left exactly as the student wrote them.
const QUOTED = /("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`[^`]*`|\/\/[^\n]*)/;

// Repairs the slips beginners and phone keyboards make, before running the code.
export function fixCode(code, setup) {
  let fixed = straighten(code)
    .split(QUOTED)
    .map((part, i) =>
      i % 2
        ? part
        : part
            .replace(/\b(Console|Let|Const|Var|If|Else|For|While)\b/g, (word) => word.toLowerCase())
            .replace(/\bconsole\.Log\b/g, 'console.log')
            .replace(/\bnumber\(/g, 'Number('),
    )
    .join('');
  // typing a given line again is fine: drop it, instead of "already declared"
  for (const [, name] of setup.matchAll(/(?:const|let|var)\s+([A-Za-z_]\w*)/g)) {
    fixed = fixed.replace(new RegExp(`^[ \\t]*(?:const|let|var)[ \\t]+${name}[ \\t]*=[^;\\n]*;?[ \\t]*$`, 'gm'), '');
  }
  return fixed;
}

// Error messages in everyday words.
export function friendly(error) {
  if (!error) return null;
  const unknown = error.match(/ReferenceError: '?([^' ]+)'? is not defined/);
  if (unknown) return `JavaScript does not know "${unknown[1]}". Check the spelling, or put quotes around text.`;
  if (error.startsWith('SyntaxError')) return 'Something is missing or extra. Check the brackets ( ) { } and the quotes.';
  if (/constant|read-only|'.*' is read-only/i.test(error)) return 'A const cannot be changed. Use let instead.';
  if (/never stops|Too many lines/.test(error)) return 'Your loop never stops. Check the condition and the i++ or i--.';
  return error;
}

export const MAX_CODE = 2000;
export const MAX_LINES = 100;
