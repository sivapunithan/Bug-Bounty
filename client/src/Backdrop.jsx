import { Braces, Bug, Code, Lightbulb, Terminal, Trophy } from 'lucide-react';

// Decoration only: code signs and icons scattered around the edges, behind everything.
// [what, left %, top %, size in rem, tilt in degrees]
const ITEMS = [
  [Bug, 4, 12, 4.5, -18],
  ['{ }', 14, 78, 4, 10],
  ['===', 7, 46, 2.8, -8],
  [Braces, 22, 6, 3, 14],
  ['&&', 3, 90, 3.2, 12],
  [Terminal, 30, 90, 3.4, -10],
  ['//', 44, 3, 2.6, -12],
  [Lightbulb, 62, 91, 3.2, 14],
  ['!==', 74, 5, 2.8, 9],
  [Code, 90, 14, 4, 12],
  ['||', 95, 44, 3.2, -10],
  [Bug, 91, 76, 5, 22],
  ['++', 80, 92, 3, -14],
  [Trophy, 94, 92, 2.6, 8],
  [';', 54, 95, 3.6, 0],
];

export default function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <span className="blob one" />
      <span className="blob two" />
      {ITEMS.map(([Item, x, y, size, tilt], i) => (
        <span
          key={i}
          className="doodle"
          style={{ left: `${x}%`, top: `${y}%`, fontSize: `${size}rem`, rotate: `${tilt}deg`, animationDelay: `${-i * 0.7}s` }}
        >
          {typeof Item === 'string' ? Item : <Item size="1em" />}
        </span>
      ))}
    </div>
  );
}
