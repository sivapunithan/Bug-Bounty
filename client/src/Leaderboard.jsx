export const seconds = (ms) => `${(ms / 1000).toFixed(1)}s`;

// Most points first; on equal points the shorter total time wins.
const compare = (a, b) => b.score - a.score || a.timeMs - b.timeMs;

export const ranked = (players) => [...players].sort((a, b) => compare(a, b) || a.name.localeCompare(b.name));
// players level on points and time share a rank
export const rankOf = (players, player) => ranked(players).findIndex((p) => compare(p, player) === 0) + 1;

export default function Leaderboard({ players, limit = Infinity, full = false }) {
  if (players.length === 0) return <p className="empty">Waiting for students to join.</p>;

  const place = new Map(ranked(players).map((p, i) => [p.roll, i]));

  const row = full ? 2.3 : 3.1; // rem: row height plus the gap under it
  const columns = !full ? 1 : players.length > 36 ? 4 : players.length > 24 ? 3 : players.length > 10 ? 2 : 1;
  const shown = Math.min(players.length, limit);
  const perColumn = Math.ceil(shown / columns);

  // Rows stay in join order in the page and only move on screen; moving elements would cancel the slide.
  return (
    <ol className={`board ${full ? 'full' : ''}`} aria-label="Leaderboard" style={{ height: `${perColumn * row}rem` }}>
      {players.map((p) => {
        const at = Math.min(place.get(p.roll), shown);
        const column = Math.min(Math.floor(at / perColumn), columns - 1);
        return (
          <li
            key={p.roll}
            className={`${p.online ? '' : 'offline'} ${place.get(p.roll) >= limit ? 'below' : ''}`}
            style={{
              width: full ? `calc(${100 / columns}% - 0.5rem)` : undefined,
              transform: `translate(calc(${column} * (100% + 0.5rem)), ${(at - column * perColumn) * row}rem)`,
            }}
          >
            <span className="rank">{rankOf(players, p)}</span>
            <span className="name" title={p.online ? '' : 'offline'}>
              {p.name} <small>{p.roll}</small>
            </span>
            {p.score > 0 && <span className="time">{seconds(p.timeMs)}</span>}
            <span className="points">{p.score}</span>
          </li>
        );
      })}
    </ol>
  );
}
