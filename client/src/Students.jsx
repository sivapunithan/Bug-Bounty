import { X } from 'lucide-react';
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
                {s.code && (
                  <details>
                    <summary>code</summary>
                    <pre>{s.code}</pre>
                  </details>
                )}
              </span>
              {children(s)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// For the host: who is still working, who was slow, who is behind, and what they wrote.
export default function Students({ students, number, onClose }) {
  const working = students.filter((s) => s.ms === null);
  const slowest = students.filter((s) => s.ms !== null).sort((a, b) => b.ms - a.ms);
  const lowest = [...students].sort((a, b) => a.score - b.score || b.timeMs - a.timeMs);

  return (
    <div className="overlay" role="dialog" aria-label="Students">
      <h1>Students, task {number}</h1>
      <p className="note">Open “code” to see what a student last submitted.</p>
      <div className="lists">
        <List title="Not solved" rows={working} empty="Everyone has solved it.">
          {(s) => <small>{s.attempts === 0 ? 'no try' : `${s.attempts} ${s.attempts === 1 ? 'try' : 'tries'}`}</small>}
        </List>
        <List title="Solved, slowest first" rows={slowest} empty="Nobody yet.">
          {(s) => <b>{seconds(s.ms)}</b>}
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
