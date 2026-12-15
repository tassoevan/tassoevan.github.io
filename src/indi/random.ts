// Picks a random item, avoiding the previous one when there is a choice.
export function pick<T>(items: readonly T[], previous?: T): T {
  const candidates = items.length > 1 ? items.filter((item) => item !== previous) : items;
  return candidates[Math.floor(Math.random() * candidates.length)];
}
