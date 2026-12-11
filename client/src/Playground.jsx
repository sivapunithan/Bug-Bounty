import { Fragment, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { CircleCheck, Lightbulb, Lock, Play, Send } from 'lucide-react';
import { BLANK, fixCode, friendly, MAX_CODE, sameOutput } from '../../shared/output.js';
import { seconds } from './Leaderboard.jsx';
import { runCode } from './run.js';
import { socket } from './socket.js';

const block = (e) => e.preventDefault();

// The typed words, read back out of code the server has kept (after a reload on another phone).
const typedWords = (starter, code) => {
  const pattern = starter.split(BLANK).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\s\\S]*?)');
  return code?.match(new RegExp(`^${pattern}$`))?.slice(1);
};

// Symbols that are slow to find on a phone keyboard.
const KEYS = ['( )', '{ }', ';', '"', '=', '+', '%', '<', '>'];

// One task: type into the boxes in the code (or write it all), then Run and Submit.
export default function Playground({ question, number, take, roll, mine, locked, online }) {
  // kept on the phone, so a reload or a locked screen does not lose the work
  const key = `typed:${roll}:${take}:${question.title}`;
  const full = !question.starter; // an empty editor: the student writes all the code
  const parts = question.starter.split(BLANK);
  const editor = useRef(null);
  const [words, setWords] = useState(
    () => JSON.parse(sessionStorage.getItem(key) ?? 'null') ?? (full ? [mine?.code ?? ''] : typedWords(question.starter, mine?.code) ?? parts.slice(1).map(() => '')),
  );
  const [result, setResult] = useState(null); // { output, error, hint }
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState(false);
  const solved = mine?.solved;
  const closed = solved || locked;
  const empty = words.some((word) => !word.trim());
  const code = full ? words[0] : parts.reduce((text, part, i) => text + (words[i - 1].trim() || BLANK) + part);

  useEffect(() => sessionStorage.setItem(key, JSON.stringify(words)), [words]);

  const matches = result && !result.error && sameOutput(result.output, question.expected);
  const stuck = result && (!matches || result.hint); // first-timers get help without asking

  const change = (box, word) => {
    if (stuck) setHint(true); // keep the hint up while they fix it
    setWords(words.map((old, i) => (i === box ? word : old)));
    setResult(null);
  };

  const insert = (symbol) => {
    const box = editor.current;
    const { selectionStart: from, selectionEnd: to } = box;
    const pair = symbol.length === 3 && symbol[1] === ' ';
    const next = code.slice(0, from) + (pair ? symbol.replace(' ', '') : symbol) + code.slice(to);
    if (next.length > MAX_CODE) return;
    flushSync(() => change(0, next)); // update the box now, so the cursor can be placed
    const at = from + (pair ? 1 : symbol.length); // pairs leave the cursor between them
    box.focus();
    box.setSelectionRange(at, at);
  };

  const run = async () => {
    setBusy(true);
    const outcome = await runCode(`${question.setup}\n${fixCode(code, question.setup)}`);
    const shown = { ...outcome, error: friendly(outcome.error) };
    setResult(shown);
    setBusy(false);
    return shown;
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

  return (
    <>
      <p className="task">{question.task}</p>

      <div className="expected">
        <h3>It should print</h3>
        <pre>{question.expected}</pre>
      </div>

      <div className="editor">
        <pre className="given" aria-label="Given code">
          <code>{question.setup}</code>
        </pre>
        {full ? (
          <textarea
            ref={editor}
            value={code}
            onChange={(e) => change(0, e.target.value)}
            onPaste={block} // typed, not pasted in from somewhere else
            onDrop={block}
            readOnly={closed}
            maxLength={MAX_CODE}
            rows={Math.max(8, code.split('\n').length + 1)}
            placeholder="// write your code here"
            aria-label="Your code"
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck="false"
          />
        ) : (
        <pre className="yours">
          <code>
            {parts.map((part, i) => (
              <Fragment key={i}>
                {i > 0 && (
                  <input
                    value={words[i - 1]}
                    onChange={(e) => change(i - 1, e.target.value)}
                    onPaste={block} // typed, not pasted in from somewhere else
                    onDrop={block}
                    onKeyDown={(e) => e.key === 'Enter' && !closed && !empty && !busy && run()}
                    readOnly={closed}
                    maxLength={40}
                    style={{ width: `${Math.max(4, words[i - 1].length + 1)}ch` }}
                    aria-label={`Blank ${i}`}
                    autoCapitalize="off"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck="false"
                  />
                )}
                {part}
              </Fragment>
            ))}
          </code>
        </pre>
        )}
      </div>

      {full && !closed && (
        <div className="keys">
          {KEYS.map((symbol) => (
            // keep the keyboard open: don't take focus from the editor
            <button key={symbol} type="button" onPointerDown={block} onClick={() => insert(symbol)}>
              {symbol}
            </button>
          ))}
        </div>
      )}

      {!closed && (
        <>
          <p className="say">{stuck ? 'Not yet. Change your answer and try again.' : empty ? (full ? 'Write your code in the box' : 'Type your answer in each box') : 'Ready. Press Run to try it.'}</p>
          <div className="helpers">
            <button type="button" onClick={() => setHint(!hint)} aria-expanded={hint}>
              <Lightbulb size="1em" aria-hidden="true" /> Hint
            </button>
          </div>
          {(hint || stuck) && <p className="hint">{question.hint}</p>}
        </>
      )}

      {result && !solved && (
        <div className={`console ${result.error ? 'bad' : matches ? 'good' : ''}`} role="status">
          <h3>{result.error ? 'Something is not right' : matches ? 'Correct output. Now press Submit.' : 'Not the same yet. Yours printed:'}</h3>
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
            <button disabled={busy || empty} onClick={run}>
              <Play size="1.1em" aria-hidden="true" /> Run
            </button>
            <button className="primary" disabled={busy || empty || !online} onClick={submit}>
              <Send size="1.1em" aria-hidden="true" /> {busy ? 'Checking…' : 'Submit'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
