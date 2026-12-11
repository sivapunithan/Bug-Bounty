// Every student gets the options in a different order, so "pick B" doesn't help a neighbour.
// Seeded by roll number and question, so a reload shows the same order again.
export function optionOrder(roll, number, length) {
  let seed = number * 2654435761;
  for (const ch of String(roll)) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);

  const order = Array.from({ length }, (_, i) => i);
  for (let i = length - 1; i > 0; i--) {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822507) ^ i;
    const j = (seed >>> 0) % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
