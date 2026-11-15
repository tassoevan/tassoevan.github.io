import { MAX_ATOMIC_NUMBER } from './elements';

// The game ends when the ring holds this many pieces after a move.
export const RING_CAPACITY = 18;
// The ring starts with this many atoms.
const INITIAL_ATOMS = 6;
// Chance of drawing a fusion piece, and how many moves at most between two of them.
const FUSION_CHANCE = 0.2;
const MAX_MOVES_WITHOUT_FUSION = 4;
// Every this many moves, the atoms drawn get one atomic number heavier.
const MOVES_PER_LEVEL = 35;
// Chance of drawing an atom lighter than the current range that is still in the ring.
const LEFTOVER_CHANCE = 0.15;

export type Atom = Readonly<{ id: number; kind: 'atom'; atomicNumber: number }>;
export type FusionPiece = Readonly<{ id: number; kind: 'fusion' }>;
export type Piece = Atom | FusionPiece;

export type Fusion = Readonly<{ atomicNumber: number; chain: number; points: number }>;

// A snapshot of the ring while a move plays out, so it can be animated step by step. When
// `merge` is set, the two `absorbed` atoms are about to fuse into the piece `into`; in the next
// step, `formed` is the atom they became (and how far along the chain reaction it came).
export type Step = Readonly<{
  ring: readonly Piece[];
  merge?: Readonly<{ into: number; absorbed: readonly [number, number] }>;
  formed?: Readonly<{ id: number; chain: number }>;
}>;

export type GameState = Readonly<{
  phase: 'playing' | 'over';
  ring: readonly Piece[];
  current: Piece;
  held: Piece | undefined;
  canHold: boolean;
  moves: number;
  movesWithoutFusion: number;
  score: number;
  // Atomic numbers that appeared in this game, in ascending order.
  seen: readonly number[];
  // Fusions caused by the last move, in the order they happened.
  lastFusions: readonly Fusion[];
  // How the ring changed during the last move: the piece placed, then every fusion.
  lastSteps: readonly Step[];
  nextId: number;
  seed: number;
}>;

export type GameAction =
  | Readonly<{ type: 'place'; gap: number }>
  | Readonly<{ type: 'hold' }>
  | Readonly<{ type: 'restart'; seed: number }>;

// mulberry32: a tiny seeded PRNG, so the reducer stays pure.
function random(seed: number): [value: number, seed: number] {
  const next = (seed + 0x6d2b79f5) | 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
}

function randomInt(seed: number, max: number): [value: number, seed: number] {
  const [value, next] = random(seed);
  return [Math.floor(value * max), next];
}

function withSeen(seen: readonly number[], pieces: readonly Piece[]) {
  const all = new Set(seen);
  for (const piece of pieces) if (piece.kind === 'atom') all.add(piece.atomicNumber);
  return [...all].sort((a, b) => a - b);
}

function drawPiece(state: GameState): [Piece, GameState] {
  const id = state.nextId;
  let seed = state.seed;
  let roll: number;

  [roll, seed] = random(seed);
  if (state.movesWithoutFusion >= MAX_MOVES_WITHOUT_FUSION || roll < FUSION_CHANCE) {
    return [
      { id, kind: 'fusion' },
      { ...state, nextId: id + 1, seed, movesWithoutFusion: 0 },
    ];
  }

  const lowest = Math.min(1 + Math.floor(state.moves / MOVES_PER_LEVEL), MAX_ATOMIC_NUMBER - 2);
  const leftovers = state.ring.filter(
    (piece): piece is Atom => piece.kind === 'atom' && piece.atomicNumber < lowest,
  );

  let atomicNumber: number;
  [roll, seed] = random(seed);
  if (leftovers.length > 0 && roll < LEFTOVER_CHANCE) {
    let index: number;
    [index, seed] = randomInt(seed, leftovers.length);
    atomicNumber = leftovers[index].atomicNumber;
  } else {
    let offset: number;
    [offset, seed] = randomInt(seed, 3);
    atomicNumber = lowest + offset;
  }

  return [
    { id, kind: 'atom', atomicNumber },
    { ...state, nextId: id + 1, seed, movesWithoutFusion: state.movesWithoutFusion + 1 },
  ];
}

function neighbors(ring: readonly Piece[], index: number) {
  const left = ring[(index - 1 + ring.length) % ring.length];
  const right = ring[(index + 1) % ring.length];
  return [left, right] as const;
}

// The atomic number both neighbors share, if they are equal atoms (and two distinct pieces).
function matchingNeighbors(ring: readonly Piece[], index: number) {
  if (ring.length < 3) return undefined;
  const [left, right] = neighbors(ring, index);
  if (left.kind !== 'atom' || right.kind !== 'atom') return undefined;
  return left.atomicNumber === right.atomicNumber ? left.atomicNumber : undefined;
}

// Replaces the piece at `index` with `atom`, dropping both of its neighbors.
function merge(ring: readonly Piece[], index: number, atom: Atom) {
  const [left, right] = neighbors(ring, index);
  return ring
    .map((piece, i) => (i === index ? atom : piece))
    .filter((piece) => piece !== left && piece !== right);
}

// Fuses atoms around fusion pieces until nothing else changes. The piece just placed goes first;
// after a fusion, the new atom keeps absorbing equal pairs around it, in a chain reaction.
function resolveFusions(state: GameState, placedId: number): GameState {
  let { ring, nextId, score } = state;
  const fusions: Fusion[] = [];
  const steps: Step[] = [{ ring }];

  for (;;) {
    const candidates = ring
      .map((piece, index) => ({ piece, index }))
      .filter(({ piece }) => piece.kind === 'fusion')
      .sort((a, b) => Number(b.piece.id === placedId) - Number(a.piece.id === placedId));
    const start = candidates.find(({ index }) => matchingNeighbors(ring, index) !== undefined);
    if (!start) break;

    let index = start.index;
    let atomicNumber = matchingNeighbors(ring, index)!;
    let chain = 0;
    let id = nextId++;

    for (;;) {
      chain++;
      atomicNumber = Math.min(atomicNumber + 1, MAX_ATOMIC_NUMBER);
      const [left, right] = neighbors(ring, index);
      steps.push({ ring, merge: { into: ring[index].id, absorbed: [left.id, right.id] } });
      ring = merge(ring, index, { id, kind: 'atom', atomicNumber });
      steps.push({ ring, formed: { id, chain } });
      index = ring.findIndex((piece) => piece.id === id);

      const points = atomicNumber * chain;
      score += points;
      fusions.push({ atomicNumber, chain, points });

      const next = matchingNeighbors(ring, index);
      if (next === undefined) break;
      // A heavier pair pulls the chain up to its own atomic number.
      atomicNumber = Math.max(atomicNumber, next);
      id = nextId++;
    }
  }

  return { ...state, ring, nextId, score, lastFusions: fusions, lastSteps: steps };
}

export function createInitialState(seed: number): GameState {
  let state: GameState = {
    phase: 'playing',
    ring: [],
    current: { id: 0, kind: 'fusion' },
    held: undefined,
    canHold: true,
    moves: 0,
    movesWithoutFusion: 0,
    score: 0,
    seen: [],
    lastFusions: [],
    lastSteps: [],
    nextId: 1,
    seed,
  };

  const ring: Atom[] = [];
  for (let i = 0; i < INITIAL_ATOMS; i++) {
    const [offset, next] = randomInt(state.seed, 3);
    ring.push({ id: state.nextId, kind: 'atom', atomicNumber: 1 + offset });
    state = { ...state, nextId: state.nextId + 1, seed: next };
  }
  state = { ...state, ring };

  const [current, next] = drawPiece(state);
  return { ...next, current, seen: withSeen([], [...ring, current]) };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'restart':
      return createInitialState(action.seed);

    case 'hold': {
      if (state.phase !== 'playing' || !state.canHold) return state;
      if (state.held) return { ...state, current: state.held, held: state.current, canHold: false };
      const [current, next] = drawPiece({ ...state, held: state.current });
      return { ...next, current, canHold: false, seen: withSeen(state.seen, [current]) };
    }

    case 'place': {
      if (state.phase !== 'playing') return state;
      const gap = state.ring.length === 0 ? 0 : action.gap % state.ring.length;
      const ring = [...state.ring.slice(0, gap), state.current, ...state.ring.slice(gap)];

      const resolved = resolveFusions({ ...state, ring, moves: state.moves + 1 }, state.current.id);
      const seen = withSeen(state.seen, resolved.ring);
      if (resolved.ring.length >= RING_CAPACITY) {
        return { ...resolved, seen, phase: 'over', canHold: false };
      }

      const [current, next] = drawPiece(resolved);
      return { ...next, current, canHold: true, seen: withSeen(seen, [current]) };
    }
  }
}
