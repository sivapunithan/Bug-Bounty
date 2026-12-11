import { useEffect, useState } from 'react';
import { ArrowRight, CircleCheck, CircleX, Clock, Hourglass, Lock, Send, Timer, WifiOff } from 'lucide-react';
import Intro from './Intro.jsx';
import { ranked, rankOf, seconds } from './Leaderboard.jsx';
import Options from './Options.jsx';
import { optionOrder } from './order.js';
import { socket, useGame, useStopwatch } from './socket.js';
import Welcome from './Welcome.jsx';

// sessionStorage: survives a reload, and each tab can be a different player while testing.
const saved = () => JSON.parse(sessionStorage.getItem('player') || 'null');
const block = (e) => e.preventDefault();

const VERDICTS = {
  right: { Icon: CircleCheck, text: 'Correct, +10' },
  wrong: { Icon: CircleX, text: 'Not this time' },
  missed: { Icon: Clock, text: 'No answer' },
};

export default function Player() {
  const game = useGame();
  const { players, phase, question, results, number, total, topic, online, ended, slide, intro } = game;
  const time = useStopwatch(game);
  const [me, setMe] = useState(null);
  const [selected, setSelected] = useState({ number: 0, choice: null }); // can be changed until it is sent
  const [sending, setSending] = useState(false);
  const [name, setName] = useState(saved()?.name ?? '');
  const [roll, setRoll] = useState(saved()?.roll ?? '');
  const [error, setError] = useState('');

  const join = (data) =>
    socket.emit('join', data, (res) => {
      if (res.error) {
        setError(res.error);
        setMe(null);
        return;
      }
      sessionStorage.setItem('player', JSON.stringify({ token: res.token, name: res.name, roll: res.roll }));
      setMe(res);
      setError('');
    });

  // Rejoin by itself after a reload or a dropped network.
  useEffect(() => {
    const rejoin = () => saved() && join(saved());
    socket.on('connect', rejoin);
    if (socket.connected) rejoin();
    return () => socket.off('connect', rejoin);
  }, []);

  if (!me) {
    return (
      <main className="join">
        <Welcome />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            join({ name, roll });
          }}
        >
          <label>
            Your name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="name" />
          </label>
          <label>
            Roll number
            <input value={roll} onChange={(e) => setRoll(e.target.value)} maxLength={12} />
          </label>
          <button className="primary" disabled={!online || !name.trim() || !roll.trim()}>
            Join the game <ArrowRight size="1.1em" aria-hidden="true" />
          </button>
        </form>
        <p className="error" role="alert">
          {online ? error : 'Connecting…'}
        </p>
      </main>
    );
  }

  const mine = players.find((p) => p.roll === me.roll);
  // The server says what this student chose for whichever question is on screen.
  const answer = game.mine.number === number && game.mine.choice !== null ? game.mine : null;
  const picked = selected.number === number ? selected.choice : null;
  const chosen = answer ? answer.choice : picked;
  // the letter this student sees, for the button text
  const letter = question && picked !== null ? 'ABCD'[optionOrder(me.roll, number, question.options.length).indexOf(picked)] : '';
  const submit = () => {
    setSending(true);
    socket.timeout(5000).emit('answer', { choice: picked, number }, () => setSending(false));
  };
  const tone = !results ? '' : !answer ? 'missed' : answer.choice === results.correct ? 'right' : 'wrong';
  const verdict = VERDICTS[tone];

  if (ended) {
    const top = ranked(players).slice(0, 10);
    return (
      <main className="player">
        <h1>Final results</h1>
        {mine && (
          <p className="place">
            You are <b>#{rankOf(players, mine)}</b> of {players.length}
            <small>
              {mine.score} pts{mine.score > 0 && ` in ${seconds(mine.timeMs)}`}
            </small>
          </p>
        )}
        <h2>Top {top.length}</h2>
        <ol className="top">
          {top.map((p) => (
            <li key={p.roll} className={p.roll === me.roll ? 'me' : ''}>
              <b>{rankOf(players, p)}</b>
              <span>
                {p.name} <small>{p.roll}</small>
              </span>
              <b>{p.score}</b>
            </li>
          ))}
        </ol>
      </main>
    );
  }

  return (
    // Copying is blocked so the code can't be pasted elsewhere. A screenshot still can't be stopped.
    <main className="player" onCopy={block} onCut={block} onContextMenu={block}>
      <header>
        <span className="who">
          {me.name} <small>{me.roll}</small>
        </span>
        {/* in the header, so the question and all four answers fit on a small phone */}
        {question && !results && (
          <span className="clock" role="timer">
            <Timer size="1em" aria-hidden="true" /> {answer ? seconds(answer.ms) : `${time}s`}
          </span>
        )}
        <span className="stats">
          <b>{mine?.score ?? 0}</b> pts
          {mine && players.length > 1 && (
            <>
              {' · '}rank <b>{rankOf(players, mine)}</b>
            </>
          )}
        </span>
      </header>

      {!online && (
        <p className="notice" role="alert">
          <WifiOff size="1.1em" aria-hidden="true" /> Reconnecting…
        </p>
      )}

      {slide === 'intro' && <Intro intro={intro} />}

      {slide === 'welcome' && (
        <div className="waiting">
          <Hourglass size="2.5rem" aria-hidden="true" />
          <h2>You are in</h2>
          <p>Wait for your trainer to start.</p>
        </div>
      )}

      {slide === 'question' && phase === 'ready' && (
        <div className="waiting">
          <Hourglass size="2.5rem" aria-hidden="true" />
          <h2>
            Question {number} of {total}
          </h2>
          <p>{topic}. It appears here when your trainer opens it.</p>
        </div>
      )}

      {question && (
        <>
          {results && (
            <div className={`verdict ${tone}`} role="status">
              <verdict.Icon size="1.6rem" aria-hidden="true" />
              <span>
                {verdict.text}
                {answer && <small>You answered in {seconds(answer.ms)}</small>}
              </span>
            </div>
          )}

          <h2>{question.title}</h2>
          <pre>
            <code>{question.code}</code>
          </pre>
          <p className="ask">{results ? results.answer : 'Which one fixes it?'}</p>
          <Options
            options={question.options}
            order={optionOrder(me.roll, number, question.options.length)}
            // an unsent selection is not shown as "your answer" once the result is out
            chosen={results ? (answer?.choice ?? null) : chosen}
            results={results}
            closed={Boolean(answer) || sending || phase !== 'open'}
            onPick={(choice) => setSelected({ number, choice })}
          />

          {/* stays at the bottom of the phone, so the next step is always in view */}
          {!results && (
            <div className="send" role="status">
              {answer ? (
                <p className="sent">
                  <CircleCheck size="1.5rem" aria-hidden="true" />
                  <span>
                    Answer sent
                    <small>Wait for your trainer to show the answer</small>
                  </span>
                </p>
              ) : phase === 'locked' ? (
                <p className="sent shut">
                  <Lock size="1.4rem" aria-hidden="true" />
                  <span>
                    Answers are locked
                    <small>{picked === null ? 'No answer was sent' : 'Your choice was not sent'}</small>
                  </span>
                </p>
              ) : (
                <>
                  <button className="primary" disabled={picked === null || sending || !online} onClick={submit}>
                    <Send size="1.2em" aria-hidden="true" />
                    {sending ? 'Sending…' : picked === null ? 'Tap an answer above' : `Submit answer ${letter}`}
                  </button>
                  <small>{picked === null ? 'Faster ranks higher' : 'You can still change it. It counts only after Submit.'}</small>
                </>
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}
