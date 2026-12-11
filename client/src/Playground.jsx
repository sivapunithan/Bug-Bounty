import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { CircleCheck, Lock, Play, Send } from 'lucide-react';
import { MAX_CODE, straighten, tidy } from '../../shared/output.js';
import { seconds } from './Leaderboard.jsx';
import { runCode } from './run.js';
import { socket } from './socket.js';

// Symbols that are hard to reach on a phone keyboard.
const KEYS = ['( )', '{ }', ';', '"', '=', '+', '-', '*', '/', '%', '<', '>', '!', '&&', '||'];
const block = (e) => e.preventDefault();

// One task: the given lines, the expected output, an editor, Run and Submit.
export default function Playground({ question, number, roll, mine, locked, online }) {
  // kept on the phone, so a reload or a locked screen does not lose the work
  const key = `code:${roll}:${number}`;
  const [code, setCode] = useState(() => sessionStorage.getItem(key) ?? mine?.code ?? '');
  const [result, setResult] = useState(null); // { output, error, hint }
  const [busy, setBusy] = useState(false);
  const editor = useRef(null);
  const solved = mine?.solved;
  const closed = solved || locked;

  useEffect(() => sessionStorage.setItem(key, code), [code]);

  const insert = (text) => {
    const box = editor.current;
    const { selectionStart: from, selectionEnd: to } = box;
    const next = code.slice(0, from) + text.replace(' ', '') + code.slice(to);
    if (next.length > MAX_CODE) return;
    flushSync(() => setCode(next)); // update the box now, so the cursor can be placed
    // pairs leave the cursor between them
    const at = from + (text.length === 3 && text[1] === ' ' ? 1 : text.length);
    box.focus();
    box.setSelectionRange(at, at);
  };

  const run = async () => {
    setBusy(true);
    const outcome = await runCode(`${question.setup}\n${straighten(code)}`);
    setResult(outcome);
    setBusy(false);
    return outcome;
  };

  const submit = async () => {
    const outcome = await run();
    setBusy(true);
    socket.timeout(8000).emit('submit', { code, number }, (timeout, res) => {
      setBusy(false);
      if (timeout) return setResult({ ...outcome, error: 'No reply. Check your internet and submit again.' });
      if (!res.passed) setResult({ ...outcome, error: res.error ?? outcome.error, hint: res.hint });
    });
  };

  const matches = result && !result.error && tidy([result.output]) === question.expected;

  return (
    <>
      <p className="task">{question.task}</p>

      <div className="expected">
        <h3>Expected output</h3>
        <pre>{question.expected}</pre>
      </div>

      <div className="editor">
        <pre className="given" aria-label="Given code">
          <code>{question.setup}</code>
        </pre>
        <textarea
          ref={editor}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onPaste={block} // typed, not pasted in from somewhere else
          onDrop={block}
          readOnly={closed}
          maxLength={MAX_CODE}
          rows={Math.min(12, Math.max(5, code.split('\n').length + 1))}
          placeholder="// write your code here"
          aria-label="Your code"
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck="false"
        />
      </div>

      {!closed && (
        <div className="keys">
          {KEYS.map((k) => (
            // keep the keyboard open: don't take focus from the editor
            <button key={k} type="button" onPointerDown={block} onClick={() => insert(k)}>
              {k}
            </button>
          ))}
        </div>
      )}

      {result && !solved && (
        <div className={`console ${result.error ? 'bad' : matches ? 'good' : ''}`} role="status">
          <h3>{result.error ? 'Error' : matches ? 'Output matches' : 'Your output does not match yet'}</h3>
          <pre>{result.error ?? (result.output || '(nothing was printed)')}</pre>
          {result.hint && <p>{result.hint}</p>}
        </div>
      )}

      <div className="send" role="status">
        {solved ? (
          <p className="sent">
            <CircleCheck size="1.5rem" aria-hidden="true" />
            <span>
              Solved in {seconds(mine.ms)}
              <small>Wait for your trainer to show the answer</small>
            </span>
          </p>
        ) : locked ? (
          <p className="sent shut">
            <Lock size="1.4rem" aria-hidden="true" />
            <span>
              Answers are locked
              <small>Your code was not accepted yet</small>
            </span>
          </p>
        ) : (
          <div className="buttons">
            <button disabled={busy || !code.trim()} onClick={run}>
              <Play size="1.1em" aria-hidden="true" /> Run
            </button>
            <button className="primary" disabled={busy || !code.trim() || !online} onClick={submit}>
              <Send size="1.1em" aria-hidden="true" /> {busy ? 'Checking…' : 'Submit'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
