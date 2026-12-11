import { Check, X } from 'lucide-react';
import { seconds } from './Leaderboard.jsx';

function List({ title, rows, empty, children }) {
  return (
    <section>
      <h2>
        {title} <small>{rows.length}</small>
      </h2>
      {rows.length === 0 ? (
        <p className="empty">{empty}</p>
      ) : (
        <ul>
          {rows.map((s) => (
            <li key={s.roll}>
              <span>
                {s.name} <small>{s.roll}</small>
                {!s.online && <small> · offline</small>}
              </span>
              {children(s)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// For the host: who still has to answer, who was slow, and who is behind.
export default function Students({ students, phase, number, onClose }) {
  const missing = students.filter((s) => s.ms === null);
  const slowest = students.filter((s) => s.ms !== null).sort((a, b) => b.ms - a.ms);
  const lowest = [...students].sort((a, b) => a.score - b.score || b.timeMs - a.timeMs);

  return (
    <div className="overlay" role="dialog" aria-label="Students">
      <h1>Students, question {number}</h1>
      <p className="note">{phase === 'revealed' ? 'Ticks and crosses show who was right.' : 'Right or wrong shows after you reveal the answer.'}</p>
      <div className="lists">
        <List title="Not answered" rows={missing} empty="Everyone has answered.">
          {() => null}
        </List>
        <List title="Slowest first" rows={slowest} empty="No answers yet.">
          {(s) => (
            <>
              <b>{seconds(s.ms)}</b>
              {s.right === true && <Check className="right" size="1.2em" aria-label="right" />}
              {s.right === false && <X className="wrong" size="1.2em" aria-label="wrong" />}
            </>
          )}
        </List>
        <List title="Lowest score first" rows={lowest} empty="Nobody has joined.">
          {(s) => <b>{s.score} pts</b>}
        </List>
      </div>
      <nav>
        <button className="primary" onClick={onClose}>
          <X size="1.1em" aria-hidden="true" /> Close
        </button>
      </nav>
    </div>
  );
}
