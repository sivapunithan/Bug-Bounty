import { useEffect, useState } from 'react';
import { ArrowRight, CircleCheck, CircleX, Hourglass, Timer, WifiOff } from 'lucide-react';
import Intro from './Intro.jsx';
import { ranked, rankOf, seconds } from './Leaderboard.jsx';
import Playground from './Playground.jsx';
import { socket, useGame, useStopwatch } from './socket.js';
import Welcome from './Welcome.jsx';

// sessionStorage: survives a reload, and each tab can be a different player while testing.
const saved = () => JSON.parse(sessionStorage.getItem('player') || 'null');
const block = (e) => e.preventDefault();

export default function Player() {
  const game = useGame();
  const { players, phase, question, results, number, total, topic, online, ended, slide, intro } = game;
  const time = useStopwatch(game);
  const [me, setMe] = useState(null);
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
  // The server says how far this student got with whichever task is on screen.
  const answer = game.mine.number === number ? game.mine : null;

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
    // Copying is blocked so code can't be passed around. A screenshot still can't be stopped.
    <main className="player" onCopy={block} onCut={block}>
      <header>
        <span className="who">
          {me.name} <small>{me.roll}</small>
        </span>
        {/* in the header, so the question and all four answers fit on a small phone */}
        {question && !results && (
          <span className="clock" role="timer">
            <Timer size="1em" aria-hidden="true" /> {answer?.solved ? seconds(answer.ms) : `${time}s`}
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
            Task {number} of {total}
          </h2>
          <p>{topic}. It appears here when your trainer opens it.</p>
        </div>
      )}

      {question && (
        <>
          {results && (
            <div className={`verdict ${answer?.solved ? 'right' : 'wrong'}`} role="status">
              {answer?.solved ? <CircleCheck size="1.6rem" aria-hidden="true" /> : <CircleX size="1.6rem" aria-hidden="true" />}
              <span>
                {answer?.solved ? 'Solved, +10' : 'Not solved'}
                {answer?.solved && <small>You took {seconds(answer.ms)}</small>}
              </span>
            </div>
          )}

          <h2>{question.title}</h2>
          {results ? (
            <>
              <p className="ask">One way to write it</p>
              <pre>
                <code>{`${question.setup}\n\n${results.solution}`}</code>
              </pre>
              <div className="expected">
                <h3>Output</h3>
                <pre>{results.output}</pre>
              </div>
            </>
          ) : (
            // the key gives each task, and each fresh start of it, its own empty boxes
            <Playground key={`${number}:${game.take}`} take={game.take} question={question} number={number} roll={me.roll} mine={answer} locked={phase === 'locked'} online={online} />
          )}
        </>
      )}
    </main>
  );
}
