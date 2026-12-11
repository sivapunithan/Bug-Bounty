import { Crown, Medal } from 'lucide-react';
import { ranked, seconds } from './Leaderboard.jsx';

export default function Podium({ players }) {
  const top = ranked(players).filter((p) => p.score > 0).slice(0, 3);
  if (top.length === 0) return <p className="empty">Nobody has scored yet.</p>;

  // shown as 2nd, 1st, 3rd, like a real podium
  return (
    <div className="podium">
      {[1, 0, 2].map((i) => {
        const player = top[i];
        if (!player) return null;
        const Icon = i === 0 ? Crown : Medal;
        return (
          <div key={player.roll} className={`step place${i + 1}`}>
            <Icon size="3rem" aria-hidden="true" />
            <strong>{player.name}</strong>
            <span>Roll {player.roll}</span>
            <div className="block">
              <em>{i + 1}</em>
              <span>
                {player.score} pts in {seconds(player.timeMs)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
