import { clsx } from 'clsx';
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { useRef, useState } from 'react';
import type { Piece, Step } from '../game';
import { FusionBurstBehind, FusionBurstFlash } from './FusionBurst';
import PieceToken, { describePiece } from './PieceToken';

// Sizes in container units (cqw: 1% of the board width).
const RADIUS = 40; // from the center to the pieces in the ring
const PIECE_SIZE = 12; // piece diameter (fits the whole ring capacity side by side)
const CENTER_SCALE = 1.6; // the piece waiting in the middle is bigger
const GRAB_RADIUS = 14; // pressing this close to the center picks up the piece
const DROP_RADIUS = 22; // dropping closer than this puts the piece back in the middle
const DRAG_THRESHOLD = 6; // pixels the pointer must move before a press becomes a drag

// Angles are in degrees, clockwise from the top. Gap `i` sits right before piece `i`.
function gapAngle(gap: number, count: number) {
  return count === 0 ? 0 : (360 * (gap - 0.5)) / count;
}

// The gap closest to an angle.
function nearestGap(angle: number, count: number) {
  return count === 0 ? 0 : Math.round((angle * count) / 360 + 0.5) % count;
}

// `target` shifted by whole turns to be as close as possible to `from`, so that a transition
// between them takes the short way around instead of spinning across the top.
function closestTurn(target: number, from: number) {
  return target + 360 * Math.round((from - target) / 360);
}

type Polar = Readonly<{ angle: number; radius: number }>;

function pointerPolar(event: PointerEvent<HTMLElement>): Polar {
  const box = event.currentTarget.getBoundingClientRect();
  const x = event.clientX - box.left - box.width / 2;
  const y = event.clientY - box.top - box.height / 2;
  const angle = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
  return { angle, radius: (Math.hypot(x, y) / box.width) * 100 };
}

// Rotating, moving out and rotating back keeps the piece upright; transitions between two of
// these interpolate the angle, so pieces travel along the ring instead of cutting across it.
function transform({ angle, radius }: Polar, scale: number) {
  return `rotate(${angle}deg) translateY(${-radius}cqw) rotate(${-angle}deg) scale(${scale})`;
}

type Placement = Readonly<{
  piece: Piece;
  position: Polar;
  scale: number;
  opacity: number;
  isCenter: boolean;
}>;

// Where each piece goes: the ring around (leaving room at `slot`, if set), and the center piece in
// the middle or under the pointer. Absorbed atoms slide onto the piece they are fusing into.
function layout(
  ring: readonly Piece[],
  slot: number | undefined,
  merge: Step['merge'],
  center: Piece | undefined,
  drag: Polar | undefined,
): Placement[] {
  const count = ring.length + (slot === undefined ? 0 : 1);
  const angles = new Map(
    ring.map((piece, i) => [
      piece.id,
      (360 * (slot !== undefined && i >= slot ? i + 1 : i)) / count,
    ]),
  );

  const placements: Placement[] = ring.map((piece) => {
    let angle = angles.get(piece.id)!;
    let scale = 1;
    let opacity = 1;
    if (merge?.into === piece.id) scale = 1.2;
    if (merge?.absorbed.includes(piece.id)) {
      angle = closestTurn(angles.get(merge.into)!, angle);
      scale = 0.7;
      opacity = 0;
    }
    return { piece, position: { angle, radius: RADIUS }, scale, opacity, isCenter: false };
  });

  if (center) {
    const slotAngle = slot === undefined ? 0 : (360 * slot) / count;
    placements.push({
      piece: center,
      position: drag
        ? { ...drag, angle: closestTurn(drag.angle, slotAngle) }
        : { angle: slotAngle, radius: 0 },
      scale: drag ? 1.15 : CENTER_SCALE,
      opacity: 1,
      isCenter: true,
    });
  }

  // A stable DOM order: moving a node in the DOM would restart its animations and transitions.
  return placements.sort((a, b) => a.piece.id - b.piece.id);
}

type RingProps = Readonly<{
  ring: readonly Piece[];
  // The piece waiting in the middle; missing while a move plays out.
  center: Piece | undefined;
  merge: Step['merge'];
  // Atoms formed by fusion in the last move, by id, with their position in the chain reaction.
  bursts: ReadonlyMap<number, number>;
  interactive: boolean;
  nearlyFull: boolean;
  onPlace: (gap: number) => void;
  // Shown in the middle of the board (e.g. when the game is over).
  overlay?: ReactNode;
}>;

export default function Ring({
  ring,
  center,
  merge,
  bursts,
  interactive,
  nearlyFull,
  onPlace,
  overlay,
}: RingProps) {
  const gapCount = Math.max(ring.length, 1);

  const [previewGap, setPreviewGap] = useState<number>();
  const [drag, setDrag] = useState<Polar>();
  const [focusedGap, setFocusedGap] = useState(0);
  const press = useRef<{ grabbed: boolean; x: number; y: number; moved: boolean }>(undefined);
  const gapRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const slot = interactive && previewGap !== undefined ? previewGap % gapCount : undefined;
  const placements = layout(ring, slot, merge, interactive ? center : undefined, drag);
  const tabbableGap = focusedGap % gapCount;

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!interactive || event.button !== 0) return;
    const { angle, radius } = pointerPolar(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    const grabbed = radius < GRAB_RADIUS;
    press.current = { grabbed, x: event.clientX, y: event.clientY, moved: false };
    if (!grabbed) setPreviewGap(nearestGap(angle, ring.length));
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const polar = pointerPolar(event);
    const gap = nearestGap(polar.angle, ring.length);
    const current = press.current;

    if (current?.grabbed) {
      const distance = Math.hypot(event.clientX - current.x, event.clientY - current.y);
      if (!current.moved && distance < DRAG_THRESHOLD) return;
      current.moved = true;
      setDrag(polar);
      setPreviewGap(polar.radius >= DROP_RADIUS ? gap : undefined);
    } else if (current || event.pointerType === 'mouse') {
      setPreviewGap(polar.radius >= GRAB_RADIUS ? gap : undefined);
    }
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const current = press.current;
    press.current = undefined;
    if (!current || !interactive) return;
    const { angle, radius } = pointerPolar(event);

    setDrag(undefined);
    setPreviewGap(undefined);
    // Dropping the piece back in the middle (or just tapping it) does nothing.
    if (!current.grabbed || (current.moved && radius >= DROP_RADIUS)) {
      onPlace(nearestGap(angle, ring.length));
    }
  };

  const handlePointerCancel = () => {
    press.current = undefined;
    setDrag(undefined);
    setPreviewGap(undefined);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, gap: number) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    gapRefs.current[(gap + step + gapCount) % gapCount]?.focus();
  };

  return (
    <div
      className={clsx(
        '@container relative mx-auto aspect-square w-full max-w-[32rem] touch-none select-none',
        interactive && (drag ? 'cursor-grabbing' : 'cursor-pointer'),
      )}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={() => !press.current && setPreviewGap(undefined)}
    >
      <div
        aria-hidden
        className={clsx(
          'absolute inset-[10%] rounded-full border-2 border-dashed transition-colors',
          nearlyFull ? 'border-secundary' : 'border-muted/50',
        )}
      />

      {interactive &&
        slot === undefined &&
        ring.length > 1 &&
        Array.from({ length: ring.length }, (_, gap) => (
          <span
            key={gap}
            aria-hidden
            className='bg-muted/60 absolute top-1/2 left-1/2 -m-[1cqw] size-[2cqw] rounded-full'
            style={{
              transform: transform({ angle: gapAngle(gap, ring.length), radius: RADIUS }, 1),
            }}
          />
        ))}

      {slot !== undefined && (
        <span
          aria-hidden
          className='border-secundary bg-secundary/15 absolute top-1/2 left-1/2 rounded-full border-2 border-dashed'
          style={{
            width: `${PIECE_SIZE}cqw`,
            height: `${PIECE_SIZE}cqw`,
            margin: `${-PIECE_SIZE / 2}cqw`,
            transform: transform({ angle: (360 * slot) / (ring.length + 1), radius: RADIUS }, 1),
          }}
        />
      )}

      {placements.map(({ piece, position, scale, opacity, isCenter }) => {
        const chain = bursts.get(piece.id);
        return (
          <div
            key={piece.id}
            className={clsx(
              'absolute top-1/2 left-1/2',
              // In the middle the angle is invisible, so it snaps to the slot: once placed, the piece
              // flies straight out to it. While dragged, it follows the pointer without delay.
              !isCenter &&
                'motion-safe:transition-[transform,opacity] motion-safe:duration-300 motion-safe:ease-in-out',
              isCenter && ['z-10', drag ? 'cursor-grabbing' : 'cursor-grab'],
            )}
            style={{
              width: `${PIECE_SIZE}cqw`,
              margin: `${-PIECE_SIZE / 2}cqw`,
              transform: transform(position, scale),
              opacity,
            }}
          >
            {chain !== undefined && piece.kind === 'atom' && (
              <FusionBurstBehind id={piece.id} atomicNumber={piece.atomicNumber} chain={chain} />
            )}
            <PieceToken
              piece={piece}
              size='4.4cqw'
              className='motion-safe:animate-pop relative w-full'
            />
            {chain !== undefined && <FusionBurstFlash />}
          </div>
        );
      })}

      <div
        role='group'
        aria-label='Posições no anel. Use as setas para escolher e Enter para colocar a peça do centro.'
      >
        {Array.from({ length: gapCount }, (_, gap) => {
          const before = ring[(gap - 1 + ring.length) % ring.length];
          const after = ring[gap % ring.length];
          const label =
            ring.length < 2
              ? 'Colocar a peça no anel'
              : `Colocar entre ${describePiece(before)} e ${describePiece(after)}`;
          return (
            <button
              key={gap}
              ref={(element) => {
                gapRefs.current[gap] = element;
              }}
              type='button'
              tabIndex={gap === tabbableGap ? 0 : -1}
              aria-label={label}
              aria-disabled={!interactive}
              className='sr-only'
              // The preview stays open, so the slot shows again once the move has played out.
              onClick={() => interactive && onPlace(gap)}
              onFocus={() => {
                setFocusedGap(gap);
                setPreviewGap(gap);
              }}
              onBlur={() => setPreviewGap(undefined)}
              onKeyDown={(event) => handleKeyDown(event, gap)}
            />
          );
        })}
      </div>

      {overlay && (
        <div className='absolute inset-[22%] z-20 flex items-center justify-center'>{overlay}</div>
      )}
    </div>
  );
}
