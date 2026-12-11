import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, Dices, Eye, Flag, Lightbulb, ListChecks, Lock, LockOpen, Play, Smartphone, Trophy, Users, Volume1, Volume2, VolumeX, Undo2, X, Zap, RotateCcw,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import Brand from './Brand.jsx';
import Intro from './Intro.jsx';
import Leaderboard, { seconds } from './Leaderboard.jsx';
import Podium from './Podium.jsx';
import Students from './Students.jsx';
import Welcome from './Welcome.jsx';
import Wheel from './Wheel.jsx';
import { socket, useGame, useStopwatch } from './socket.js';
import { setMuted, soundStatus, sounds, subscribeSound, unlock } from './sound.js';

const SOUND = {
  on: { Icon: Volume2, label: 'Sound on' },
  off: { Icon: VolumeX, label: 'Sound off' },
  blocked: { Icon: Volume1, label: 'Click for sound' },
};

export default function Host() {
  const game = useGame();
  const { players, phase, question, results, answered, number, total, topic, online, ended, unrevealed, slide, intro } = game;
  const time = useStopwatch(game);
  const [key, setKey] = useState(sessionStorage.getItem('hostKey') ?? '');
  const [loggedIn, setLoggedIn] = useState(false);
  const [error, setError] = useState('');
  const [wheelOpen, setWheelOpen] = useState(false);
  const [board, setBoard] = useState(null); // 'all' | 'winners'
  const [studentsOpen, setStudentsOpen] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [askRestart, setAskRestart] = useState(false); // Start again needs a second press
  const sound = useSyncExternalStore(subscribeSound, soundStatus);
  const lastPhase = useRef(phase);

  const login = (k) =>
    socket.emit('host:login', { key: k }, ({ ok }) => {
      setLoggedIn(ok);
      setError(ok ? '' : 'That key is not right. Check the server terminal.');
      if (ok) sessionStorage.setItem('hostKey', k);
    });

  // Log in again after a dropped connection, or the student list would stop arriving.
  useEffect(() => {
    const again = () => sessionStorage.getItem('hostKey') && login(sessionStorage.getItem('hostKey'));
    socket.on('connect', again);
    if (socket.connected) again();
    return () => socket.off('connect', again);
  }, []);

  useEffect(() => {
    const party = ({ right }) => {
      if (right === 0) return sounds.nobody();
      confetti({ particleCount: 160, spread: 90, startVelocity: 48, origin: { y: 0.65 }, colors: ['#c2410c', '#f59e0b', '#2f7d4f', '#1c1b18'], disableForReducedMotion: true });
      sounds.correct();
    };
    const finale = () => {
      confetti({ particleCount: 260, spread: 120, startVelocity: 55, origin: { y: 0.6 }, colors: ['#c2410c', '#f59e0b', '#2f7d4f', '#1c1b18'], disableForReducedMotion: true });
      sounds.correct();
    };
    socket.on('results', party);
    socket.on('finished', finale);
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      socket.off('results', party);
      socket.off('finished', finale);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    const before = lastPhase.current;
    lastPhase.current = phase;
    if (before === 'open' && phase === 'locked') sounds.lock();
    else if (before !== phase && phase === 'open') sounds.start();
  }, [phase]);

  useEffect(() => {
    setAskRestart(false);
  }, [game.number, game.slide, game.phase, game.take]);

  if (!loggedIn) {
    return (
      <main className="join">
        <Brand />
        <h1>Host screen</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            login(key);
          }}
        >
          <label>
            Host key
            {/* password field: the projector must not show the key */}
            <input type="password" value={key} onChange={(e) => setKey(e.target.value)} />
          </label>
          <button className="primary" disabled={!online}>
            Open <ArrowRight size="1.1em" aria-hidden="true" />
          </button>
        </form>
        <p className="error" role="alert">
          {error}
        </p>
      </main>
    );
  }

  const act = (name, data, done) =>
    socket.emit(`host:${name}`, { ...data, key }, (res) => {
      if (!res.ok) return setLoggedIn(false);
      done?.(res);
    });

  const here = players.filter((p) => p.online).length;
  const last = number === total && slide === 'question';
  const waiting = game.students.filter((s) => s.online && s.ms === null).length;
  const { Icon: SoundIcon, label: soundLabel } = SOUND[sound];

  if (ended) {
    return (
      <main className="host final">
        <h1>Final results</h1>
        <p className="note">Most points first. On equal points, the shorter total answer time wins.</p>
        <Podium players={players} />
        <nav>
          <button className="plain" onClick={() => setBoard('all')}>
            <Trophy size="1.1em" aria-hidden="true" /> Full list
          </button>
          <button className="plain" disabled={!online} onClick={() => act('resume')}>
            <Undo2 size="1.1em" aria-hidden="true" /> Back to quiz
          </button>
        </nav>
        {board && (
          <div className="overlay" role="dialog" aria-label="Full list">
            <h1>Full list</h1>
            <Leaderboard players={players} full />
            <nav>
              <button className="primary" onClick={() => setBoard(null)}>
                <X size="1.1em" aria-hidden="true" /> Close
              </button>
            </nav>
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="host">
      <header className="bar">
        <Brand />
        <span className="where">
          {slide === 'question' ? (
            <>
              Task <b>{number}</b> of {total}
              <span>{topic}</span>
            </>
          ) : (
            slide === 'intro' && <b>{topic}</b>
          )}
        </span>
        <span className="online">
          <Users size="1.1em" aria-hidden="true" /> <b>{here}</b> online
        </span>
        <button className="plain" onClick={() => (sound === 'blocked' ? unlock() : setMuted(sound === 'on'))}>
          <SoundIcon size="1.1em" aria-hidden="true" /> {soundLabel}
        </button>
      </header>

      <div className="columns">
        <section className="stage">
          {slide === 'intro' && <Intro intro={intro} />}

          {slide !== 'intro' && !question && (
            <div className="ready">
              {slide === 'welcome' ? (
                <Welcome />
              ) : (
                <>
                  <p className="eyebrow">Up next</p>
                  <h1>{topic}</h1>
                  <p>
                    <Smartphone size="1.2em" aria-hidden="true" /> The task appears on every phone when you open it.
                  </p>
                </>
              )}
              {/* on the tunnel address this is what students type; "localhost" would not help them */}
              {!['localhost', '127.0.0.1'].includes(location.hostname) && (
                <p className="address">
                  Join at <strong>{location.host}</strong>
                </p>
              )}
            </div>
          )}

          {question && (
            <>
              <div className="headline">
                <h1>{question.title}</h1>
                {results ? (
                  <span className="ended">Solution</span>
                ) : (
                  <span className="timer">{time}s</span>
                )}
              </div>

              {!results && (
                <>
                  <p className="task">{question.task}</p>
                  <div className="split">
                    <pre>
                      <code>{`${question.setup}\n\n${question.starter || '// write your code here'}`}</code>
                    </pre>
                    <div className="expected">
                      <h3>Expected output</h3>
                      <pre>{question.expected}</pre>
                    </div>
                  </div>
                  <div className="progress">
                    <p>
                      <b>{answered}</b> of {players.length} have solved it.{' '}
                      {phase === 'locked' ? 'Answers are locked.' : 'Write it on your phones.'}
                    </p>
                    <div>
                      <span style={{ width: `${players.length ? Math.min(100, (answered / players.length) * 100) : 0}%` }} />
                    </div>
                  </div>
                </>
              )}

              {results && (
                <>
                  <div className="split">
                    <pre>
                      <code>{`${question.setup}\n\n${results.solution}`}</code>
                    </pre>
                    <div className="expected">
                      <h3>Output</h3>
                      <pre>{results.output}</pre>
                    </div>
                  </div>
                  <div className="explain">
                    <p>
                      <Lightbulb size="1.3em" aria-hidden="true" /> {results.solved} solved it, {results.tried - results.solved} tried and did not.
                    </p>
                  </div>
                  {results.quickest.length > 0 ? (
                    <ol className="quickest" aria-label="Quickest to solve">
                      <li className="label">
                        <Zap size="1.1em" aria-hidden="true" /> Quickest
                      </li>
                      {results.quickest.map((p) => (
                        <li key={p.roll}>
                          {p.name} <small>{p.roll}</small> <b>{seconds(p.ms)}</b>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="empty">Nobody solved this one. Worth going through together.</p>
                  )}
                </>
              )}
            </>
          )}
        </section>

      <aside className="side">
          <h2>
            Standings <small>top 8 of {players.length}</small>
          </h2>
          <Leaderboard players={players} limit={8} />
        </aside>
      </div>

      <nav className="controls">
        <button className="plain" onClick={() => setBoard('all')}>
          <Trophy size="1.1em" aria-hidden="true" /> Leaderboard
        </button>
        <button className="plain" onClick={() => setStudentsOpen(true)}>
          <ListChecks size="1.1em" aria-hidden="true" /> Students
          {phase !== 'ready' && phase !== 'revealed' && waiting > 0 && ` (${waiting} waiting)`}
        </button>
        <button className="plain" onClick={() => setWheelOpen(true)}>
          <Dices size="1.1em" aria-hidden="true" /> Pick a roll number
        </button>
        <button className="plain" disabled={!online || slide === 'welcome'} onClick={() => act('prev')}>
          <ArrowLeft size="1.1em" aria-hidden="true" /> Back
        </button>
        {slide !== 'question' && (
          <button className="primary" disabled={!online} onClick={() => act('next')}>
            <BookOpen size="1.1em" aria-hidden="true" /> {slide === 'intro' ? 'Start tasks' : 'Begin'}
          </button>
        )}
        {slide === 'question' && phase === 'ready' && (
          <button className="primary" disabled={!online} onClick={() => act('open')}>
            <Play size="1.1em" aria-hidden="true" /> Open task
          </button>
        )}
        {phase === 'open' && (
          <button className="primary" disabled={!online} onClick={() => act('lock')}>
            <Lock size="1.1em" aria-hidden="true" /> Lock answers
          </button>
        )}
        {phase === 'locked' && (
          <>
            <button className="plain" disabled={!online} onClick={() => act('open')}>
              <LockOpen size="1.1em" aria-hidden="true" /> Unlock
            </button>
            <button className="primary" disabled={!online} onClick={() => act('reveal')}>
              <Eye size="1.1em" aria-hidden="true" /> Reveal answer
            </button>
          </>
        )}
        {slide === 'question' && phase !== 'ready' && (
          <button className="plain" disabled={!online} onClick={() => (askRestart ? act('restart') : setAskRestart(true))} onBlur={() => setAskRestart(false)}>
            <RotateCcw size="1.1em" aria-hidden="true" /> {askRestart ? 'Clear all answers?' : 'Start again'}
          </button>
        )}
        {slide === 'question' && (
          <button className={phase === 'revealed' && !last ? 'primary' : 'plain'} disabled={!online || last} onClick={() => act('next')}>
            Next <ArrowRight size="1.1em" aria-hidden="true" />
          </button>
        )}
        <button className={phase === 'revealed' && last ? 'primary' : 'plain'} disabled={!online} onClick={() => setConfirmEnd(true)}>
          <Flag size="1.1em" aria-hidden="true" /> End quiz
        </button>
      </nav>

      {board && (
        <div className="overlay" role="dialog" aria-label="Leaderboard">
          <h1>Leaderboard</h1>
          <p className="note">Most points first. On equal points, the shorter total answer time wins.</p>
          <Leaderboard players={players} full />
          <nav>
            <button className="primary" onClick={() => setBoard(null)}>
              <X size="1.1em" aria-hidden="true" /> Close
            </button>
          </nav>
        </div>
      )}

      {confirmEnd && (
        <div className="overlay confirm" role="dialog" aria-label="End the quiz">
          <h1>End the quiz and publish results?</h1>
          <p className="note">The winners show here and every student sees their place.</p>
          {unrevealed > 0 && (
            <p className="error">
              {unrevealed} solved {unrevealed === 1 ? 'task is' : 'tasks are'} not revealed yet and will not count.
            </p>
          )}
          <nav>
            <button className="plain" onClick={() => setConfirmEnd(false)}>
              <X size="1.1em" aria-hidden="true" /> Not yet
            </button>
            <button
              className="primary"
              onClick={() => {
                setConfirmEnd(false);
                setBoard(null);
                act('finish');
              }}
            >
              <Flag size="1.1em" aria-hidden="true" /> Publish results
            </button>
          </nav>
        </div>
      )}

      {studentsOpen && <Students students={game.students} number={number} onClose={() => setStudentsOpen(false)} />}

      {wheelOpen && <Wheel game={game} act={act} onClose={() => setWheelOpen(false)} />}
    </main>
  );
}
