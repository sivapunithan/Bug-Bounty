import { useEffect, useRef, useState } from 'react';
import { Dices, RotateCcw, X } from 'lucide-react';
import { rollPool } from '../../shared/rolls.js';
import { sounds } from './sound.js';

const COLORS = ['#c2410c', '#e9e4d8', '#2b2a26', '#f2b880', '#fbfaf6', '#6f6a5e'];
const INK = ['#fff', '#1c1b18', '#fff', '#1c1b18', '#1c1b18', '#fff']; // label colour on each of the above

// Neighbours never share a colour, including the last and the first.
const colorOf = (i, count) => (i === count - 1 && i % COLORS.length === 0 ? 3 : i % COLORS.length);

// A point on the wheel; angle in degrees, clockwise from the top.
const point = (angle, radius) => {
  const rad = (angle * Math.PI) / 180;
  return `${radius * Math.sin(rad)},${-radius * Math.cos(rad)}`;
};

const savedRange = () => {
  try {
    return JSON.parse(localStorage.getItem('rollRange'));
  } catch {
    return null;
  }
};

export default function Wheel({ game, act, onClose }) {
  const { spin, picked, online } = game;
  const [range, setRange] = useState(() => savedRange() ?? { from: '1', to: '55', absent: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const disc = useRef(null);

  const waiting = rollPool(range, picked);
  const pool = spin?.pool ?? waiting ?? [];
  const slice = 360 / Math.max(pool.length, 1);
  const angle = spin ? 360 - (pool.indexOf(spin.roll) + 0.5) * slice : 0; // puts the pick under the pointer
  const spinning = spin !== null && !done;

  // Runs once per spin. A screen opened afterwards shows the result without spinning.
  useEffect(() => {
    if (!spin) return;
    const ms = Math.max(0, spin.endsAt - performance.now());
    setDone(ms === 0);
    if (ms === 0) return;
    const animation = disc.current.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${360 * 6 + angle}deg)` }], {
      duration: ms,
      easing: 'cubic-bezier(0.15, 0.7, 0.1, 1)',
    });
    const timer = setTimeout(() => {
      setDone(true);
      sounds.picked();
    }, ms);
    // ticks spread further apart as the wheel slows
    const ticks = Array.from({ length: 30 }, (_, i) => setTimeout(sounds.tick, ms * 0.9 * (i / 30) ** 2));
    return () => {
      clearTimeout(timer);
      ticks.forEach(clearTimeout);
      animation.cancel();
    };
  }, [spin?.id]);

  const change = (field) => (e) => {
    const next = { ...range, [field]: e.target.value };
    setRange(next);
    try {
      localStorage.setItem('rollRange', JSON.stringify(next));
    } catch {
      // not saved: the boxes just start at 1 to 55 next time
    }
  };

  return (
    <div className="overlay" role="dialog" aria-label="Pick a roll number">
      <div className="wheel">
        <div className="pointer" aria-hidden="true" />
        <svg viewBox="-102 -102 204 204" aria-hidden="true">
          <g ref={disc} style={{ transform: `rotate(${angle}deg)` }}>
            <circle r="100" fill={COLORS[0]} />
            {pool.length > 1 &&
              pool.map((n, i) => (
                <path
                  key={n}
                  fill={COLORS[colorOf(i, pool.length)]}
                  d={`M0,0 L${point(i * slice, 100)} A100,100 0 ${slice > 180 ? 1 : 0} 1 ${point((i + 1) * slice, 100)} Z`}
                />
              ))}
            {pool.map((n, i) => (
              <text
                key={n}
                transform={`rotate(${(i + 0.5) * slice - 90})`}
                x="94"
                fontSize={Math.min(9, slice * 1.1)}
                fill={INK[colorOf(i, pool.length)]}
              >
                {n}
              </text>
            ))}
          </g>
        </svg>
      </div>

      <p className="result" aria-live="polite">
        {spin ? (done ? `Roll number ${spin.roll}!` : 'Spinning…') : `${pool.length} in the draw`}
      </p>
      {error && <p className="error">{error}</p>}

      <div className="range">
        <label>
          From
          <input type="number" min="0" value={range.from} onChange={change('from')} />
        </label>
        <label>
          To
          <input type="number" min="0" value={range.to} onChange={change('to')} />
        </label>
        <label>
          Absent
          <input value={range.absent} onChange={change('absent')} placeholder="4, 17, 23-25" />
        </label>
      </div>

      <nav>
        <button className="primary" disabled={!online || spinning} onClick={() => act('spin', range, (res) => setError(res.error ?? ''))}>
          <Dices size="1.1em" aria-hidden="true" /> Spin
        </button>
        <button className="plain" disabled={!online || picked.length === 0} onClick={() => act('resetPicks', {}, () => setError(''))}>
          <RotateCcw size="1.1em" aria-hidden="true" /> Reset picks
        </button>
        <button className="plain" onClick={onClose}>
          <X size="1.1em" aria-hidden="true" /> Close
        </button>
      </nav>

      {/* the newest number is left out until the wheel has stopped */}
      <p className="history">Picked: {(spinning ? picked.slice(0, -1) : picked).join(', ') || 'none yet'}</p>
    </div>
  );
}
