import { useEffect, useState } from 'react';
import { CircleCheck, Lightbulb, Lock, Play, RotateCcw, Send } from 'lucide-react';
import { BLANK, fixCode, friendly, MAX_CODE, sameOutput } from '../../shared/output.js';
import { seconds } from './Leaderboard.jsx';
import { runCode } from './run.js';
import { socket } from './socket.js';

const block = (e) => e.preventDefault();

// One task: fill the blanks by tapping words, then Run and Submit.
export default function Playground({ question, number, roll, mine, locked, online }) {
  // kept on the phone, so a reload or a locked screen does not lose the work
  const key = `code:${roll}:${question.starter}`;
  const [code, setCode] = useState(() => sessionStorage.getItem(key) ?? mine?.code ?? question.starter);
  const [result, setResult] = useState(null); // { output, error, hint }
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState(false);
  const solved = mine?.solved;
  const closed = solved || locked;
  const blanks = code.split(BLANK).length - 1;

  useEffect(() => sessionStorage.setItem(key, code), [code]);

  const change = (next) => {
    setCode(next);
    setResult(null);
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

  const matches = result && !result.error && sameOutput(result.output, question.expected);
  const stuck = result && (!matches || result.hint); // first-timers get help without asking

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
        <textarea
          value={code}
          onChange={(e) => change(e.target.value)}
          onPaste={block} // typed or tapped, not pasted in from somewhere else
          onDrop={block}
          readOnly={closed}
          maxLength={MAX_CODE}
          rows={code.split('\n').length + 1}
          aria-label="Your code"
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck="false"
        />
      </div>

      {!closed && (
        <>
          <p className="say">{blanks > 0 ? `Tap a word to fill the ${BLANK}` : stuck ? 'Not yet. Tap Start again and try another word.' : 'All filled. Press Run to try it.'}</p>
          <div className="chips">
            {question.chips.map((word) => (
              // fills the first blank; the phone keyboard stays closed
              <button key={word} type="button" disabled={blanks === 0} onClick={() => change(code.replace(BLANK, () => word))}>
                {word}
              </button>
            ))}
          </div>
          <div className="helpers">
            <button type="button" onClick={() => change(question.starter)}>
              <RotateCcw size="1em" aria-hidden="true" /> Start again
            </button>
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
            <button disabled={busy || blanks > 0} onClick={run}>
              <Play size="1.1em" aria-hidden="true" /> Run
            </button>
            <button className="primary" disabled={busy || blanks > 0 || !online} onClick={submit}>
              <Send size="1.1em" aria-hidden="true" /> {busy ? 'Checking…' : 'Submit'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
