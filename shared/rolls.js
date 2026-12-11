// Used by the server to pick, and by the host screen to draw the wheel.
export const MAX_ROLLS = 300;

// "4, 17, 23-25" -> Set {4, 17, 23, 24, 25}
export function parseAbsent(text) {
  const out = new Set();
  for (const part of String(text ?? '').slice(0, 500).split(/[,\s]+/)) {
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) continue;
    const from = Number(m[1]);
    const to = Math.min(Number(m[2] ?? m[1]), from + MAX_ROLLS);
    for (let n = from; n <= to; n++) out.add(n);
  }
  return out;
}

// Roll numbers still in the draw, or null if the range is not usable.
export function rollPool({ from, to, absent }, picked) {
  const a = Number(from);
  const b = Number(to);
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < a || b - a >= MAX_ROLLS) return null;
  const skip = new Set([...parseAbsent(absent), ...picked]);
  return Array.from({ length: b - a + 1 }, (_, i) => a + i).filter((n) => !skip.has(n));
}
