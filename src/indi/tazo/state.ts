// Tazo, the pocket Tasso she looks after. His needs drain slowly with real time, even while
// the page is closed: each visit works out how long she was away. He never dies or runs away; at
// worst he misses her, and one round of care cheers him up again.

export type Need = 'belly' | 'energy' | 'joy' | 'clean';

export type Stats = Readonly<Record<Need, number>>;

export type TazoState = Readonly<{
  stats: Stats;
  asleep: boolean;
  // When the stats were last brought up to date, which is also the last time she was here.
  updatedAt: number;
  // The day he arrived, for the "together for N days" count.
  adoptedAt: number;
}>;

export const NEEDS: readonly Need[] = ['belly', 'energy', 'joy', 'clean'];

// Points lost (or, for sleeping energy, gained) per hour. Made for one visit a day: after a full
// day away he is hungry, bored and asks for care, but never empty after a single night. Energy
// drains slowest, so he is not always asking for bed. Sleeping refills it in about five hours.
const AWAKE_RATES: Stats = { belly: -3, energy: -1.25, joy: -3, clean: -2 };
const ASLEEP_RATES: Stats = { belly: -1, energy: 20, joy: -0.5, clean: -0.5 };

const HOUR = 60 * 60 * 1000;
// Away for longer than this, he greets her saying he missed her.
export const MISSED_AFTER = 12 * HOUR;
// Below this, a need shows on his face and he asks for it.
export const LOW = 30;

const STORAGE_KEY = 'indi:tazo';
const START: Stats = { belly: 80, energy: 80, joy: 80, clean: 80 };

const clamp = (value: number) => Math.min(100, Math.max(0, value));

function fresh(now: number): TazoState {
  return { stats: START, asleep: false, updatedAt: now, adoptedAt: now };
}

function isStats(value: unknown): value is Stats {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return NEEDS.every((need) => typeof record[need] === 'number' && Number.isFinite(record[need]));
}

export function load(now = Date.now()): TazoState {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (typeof value !== 'object' || value === null) return fresh(now);
    const { stats, asleep, updatedAt, adoptedAt } = value as Record<string, unknown>;
    if (
      !isStats(stats) ||
      typeof asleep !== 'boolean' ||
      typeof updatedAt !== 'number' ||
      typeof adoptedAt !== 'number'
    ) {
      return fresh(now);
    }
    return { stats, asleep, updatedAt, adoptedAt };
  } catch {
    return fresh(now);
  }
}

export function save(state: TazoState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private browsing may block storage; he then lives only for this visit.
  }
}

// Lets the time since the last update pass. A clock set backwards counts as no time at all.
export function advance(state: TazoState, now = Date.now()): TazoState {
  const hours = Math.max(0, now - state.updatedAt) / HOUR;
  const rates = state.asleep ? ASLEEP_RATES : AWAKE_RATES;
  const stats = Object.fromEntries(
    NEEDS.map((need) => [need, clamp(state.stats[need] + rates[need] * hours)]),
  ) as Stats;
  return { ...state, stats, updatedAt: now };
}

export function change(state: TazoState, delta: Partial<Stats>): TazoState {
  const stats = Object.fromEntries(
    NEEDS.map((need) => [need, clamp(state.stats[need] + (delta[need] ?? 0))]),
  ) as Stats;
  return { ...state, stats };
}

// The most pressing need, if any is low.
export function lowestNeed({ stats }: TazoState): Need | undefined {
  const need = NEEDS.reduce((lowest, need) => (stats[need] < stats[lowest] ? need : lowest));
  return stats[need] < LOW ? need : undefined;
}

// Whole calendar days since he arrived, counted in her time zone.
export function daysTogether({ adoptedAt }: TazoState, now = Date.now()) {
  const midnight = (time: number) => new Date(time).setHours(0, 0, 0, 0);
  return Math.round((midnight(now) - midnight(adoptedAt)) / (24 * HOUR));
}
