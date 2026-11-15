// Progress kept only in this browser (localStorage): the best score and the elements discovered
// across games. Nothing leaves the device, and the game works the same if storage is unavailable.

const KEY = 'edu.fusao';

export type Progress = Readonly<{ bestScore: number; discovered: readonly number[] }>;

const EMPTY: Progress = { bestScore: 0, discovered: [] };

export function loadProgress(): Progress {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (typeof data !== 'object' || data === null) return EMPTY;
    const { bestScore, discovered } = data as Record<string, unknown>;
    return {
      bestScore: typeof bestScore === 'number' ? bestScore : 0,
      discovered: Array.isArray(discovered)
        ? discovered.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 118)
        : [],
    };
  } catch {
    return EMPTY;
  }
}

export function saveProgress(progress: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Storage may be full or blocked (e.g. private browsing); progress just won't be kept.
  }
}
