import type { CSSProperties } from 'react';
import { atomClass } from './PieceToken';

// Deterministic noise in [0, 1), so each burst looks irregular but rendering stays pure.
function noise(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

type FusionBurstProps = Readonly<{
  // Used as the seed for the particles' directions, so every burst is a bit different.
  id: number;
  atomicNumber: number;
  // Position in the chain reaction: later fusions burst bigger.
  chain: number;
}>;

// Particles fly out of the atom just formed, behind it, with a shockwave in its color; a flash
// covers the atom itself. Rendered inside the piece, so it moves with it. Purely decorative.
export function FusionBurstBehind({ id, atomicNumber, chain }: FusionBurstProps) {
  const level = Math.min(chain, 4);
  const count = 10 + 4 * level;
  const colors = [atomClass(atomicNumber), 'bg-fieldpoppy', 'bg-lazylizard'];

  return (
    <div aria-hidden className='pointer-events-none absolute inset-0 motion-reduce:hidden'>
      <span
        className={`animate-burst-wave absolute inset-0 rounded-full ${colors[0]}`}
        style={
          {
            '--wave-scale': 2 + 0.4 * level,
            // Only a thin ring of the disc shows.
            mask: 'radial-gradient(circle closest-side, transparent 80%, black 84%, black 98%, transparent)',
          } as CSSProperties
        }
      />
      {Array.from({ length: count }, (_, i) => {
        const seed = id * 97 + i;
        const size = 1.8 + noise(seed) * 1.6;
        const style = {
          width: `${size}cqw`,
          height: `${size}cqw`,
          margin: `${-size / 2}cqw`,
          '--angle': `${(360 * (i + noise(seed + 0.5) * 0.8)) / count}deg`,
          '--distance': `${6 + 2 * level + noise(seed + 0.25) * (4 + 2 * level)}cqw`,
          animationDelay: `${Math.round(noise(seed + 0.75) * 120)}ms`,
        } as CSSProperties;
        return (
          <span
            key={i}
            className={`animate-burst-particle absolute top-1/2 left-1/2 rounded-full ${colors[i % colors.length]}`}
            style={style}
          />
        );
      })}
    </div>
  );
}

export function FusionBurstFlash() {
  return (
    <span
      aria-hidden
      className='animate-burst-flash bg-extratinge pointer-events-none absolute inset-0 rounded-full motion-reduce:hidden'
    />
  );
}
