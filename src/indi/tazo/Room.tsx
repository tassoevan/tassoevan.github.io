import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';

export type Playmate = 'nana' | 'lolo';

const HEART = 'M0,4 C-8,-4 -6,-12 0,-7 C6,-12 8,-4 0,4 Z';

// Daytime between 6 a.m. and 6 p.m., by her clock.
function isDaytime() {
  const hour = new Date().getHours();
  return hour >= 6 && hour < 18;
}

function Window() {
  const day = isDaytime();
  return (
    <g stroke='#111' strokeWidth={3.5} strokeLinejoin='round'>
      <rect x={26} y={28} width={72} height={60} rx={4} fill={day ? '#bfe3f5' : '#1f2a4a'} />
      {day ? (
        <circle cx={78} cy={48} r={10} fill='#f7d154' strokeWidth={2.5} />
      ) : (
        <path d='M80,38 a12,12 0 1 0 6,20 a9,9 0 1 1 -6,-20 Z' fill='#f3e3a0' strokeWidth={2.5} />
      )}
      <path d='M62,28 V88 M26,58 H98' strokeWidth={3} />
    </g>
  );
}

// A little framed heart on the wall.
function Picture() {
  return (
    <g>
      <rect
        x={210}
        y={34}
        width={58}
        height={46}
        className='fill-frame stroke-frame-edge'
        strokeWidth={4}
      />
      <path d={HEART} transform='translate(239 59) scale(1.6)' fill='#d0435b' />
    </g>
  );
}

function Hearts() {
  return (
    <g fill='#d0435b'>
      {/* Around his head, clear of the speech bubble. */}
      {[-56, -42, 42, 56].map((dx, i) => (
        <g key={dx} transform={`translate(${150 + dx} ${152 - (i % 2) * 16}) scale(1.3)`}>
          <path className='float-heart' style={{ animationDelay: `${i * 0.25}s` }} d={HEART} />
        </g>
      ))}
    </g>
  );
}

const BUBBLES: readonly (readonly [number, number, number, number])[] = [
  [104, 180, 9, 0],
  [120, 140, 6, 0.3],
  [192, 170, 8, 0.15],
  [200, 132, 5, 0.6],
  [110, 214, 7, 0.8],
  [196, 206, 10, 0.45],
  [150, 108, 6, 1],
];

function Bubbles() {
  return (
    <g fill='#fff' fillOpacity={0.6} stroke='#7fb7d6' strokeWidth={2}>
      {BUBBLES.map(([cx, cy, r, delay]) => (
        <circle
          key={`${cx}${cy}`}
          className='float-bubble'
          style={{ animationDelay: `${delay}s` }}
          cx={cx}
          cy={cy}
          r={r}
        />
      ))}
    </g>
  );
}

// Where the girls stand when they come to play: Nana on the left, Lolô on the right, both a lot
// bigger than him. `x` is the middle of their feet, where the ball reaches them.
const PLAYMATE_SLOTS: Record<
  Playmate,
  { transform: string; side: 'left' | 'right'; label: string; x: number }
> = {
  nana: { transform: 'translate(15 85) scale(0.78)', side: 'left', label: 'Nana', x: 62 },
  lolo: { transform: 'translate(198 100) scale(0.7)', side: 'right', label: 'Lolô', x: 240 },
};
const TAZO_X = 150;

// The ball flies back and forth between the two ends of the game. With both girls there, it goes
// over Tazo's head, and he jumps in the middle trying to catch it.
function Ball({ from, to }: Readonly<{ from: number; to: number }>) {
  const style = {
    '--reach': `${(to - from) / 2}px`,
    '--height': `${to - from > 120 ? 130 : 72}px`,
  } as CSSProperties;
  return (
    <g transform={`translate(${(from + to) / 2} 222)`}>
      <g className='ball-pass' style={style}>
        <g stroke='#111' strokeWidth={2.5}>
          <circle r={13} fill='#e08a9c' />
          <path d='M-12,-5 Q0,2 12,-5' fill='none' stroke='#fff' strokeWidth={3} />
        </g>
      </g>
    </g>
  );
}

// Wavy lines rising off him when he needs a bath.
function Smell() {
  return (
    <g fill='none' strokeLinecap='round'>
      {[106, 194].map((x, i) => (
        <path
          key={x}
          className='flork-steam'
          style={{ stroke: '#8aa35a', animationDelay: `${i * 0.7}s` }}
          d={`M${x},${178} q-4,-6 0,-12 q4,-6 0,-12`}
        />
      ))}
    </g>
  );
}

type RoomProps = Readonly<{
  tazo: ReactNode;
  asleep: boolean;
  hearts: boolean;
  bubbles: boolean;
  // The girls who came to play, if any; the ball shows up with them.
  playmates: readonly Readonly<{ character: Playmate; node: ReactNode }>[];
  smelly: boolean;
  onPet: () => void;
  onPlaymateTap: (character: Playmate) => void;
}>;

// Makes a drawn character work as a button, by mouse, touch or keyboard.
function tappable(label: string, onTap: () => void) {
  return {
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    className: 'flork-target cursor-pointer',
    onClick: onTap,
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      onTap();
    },
  };
}

export default function Room({
  tazo,
  asleep,
  hearts,
  bubbles,
  playmates,
  smelly,
  onPet,
  onPlaymateTap,
}: RoomProps) {
  const ends = playmates.map(({ character }) => PLAYMATE_SLOTS[character].x);
  const ballFrom = Math.min(TAZO_X, ...ends);
  const ballTo = playmates.length > 1 ? Math.max(...ends) : Math.max(TAZO_X, ...ends);

  return (
    <svg
      viewBox='0 0 300 250'
      role='group'
      aria-label='O quartinho do Tazo'
      className='block h-auto w-full'
    >
      <rect width={300} height={250} className='fill-wall' />
      <Window />
      <Picture />
      <rect y={212} width={300} height={38} className='fill-floor' />
      {/* His cushion bed. */}
      <ellipse cx={150} cy={226} rx={74} ry={15} fill='#7d2236' stroke='#111' strokeWidth={3.5} />

      {asleep && <rect width={300} height={250} className='scene-dim' />}
      {smelly && <Smell />}

      {/* Pocket-sized, standing on his cushion. */}
      <g transform='translate(109 101) scale(0.68)'>
        <g {...tappable(asleep ? 'Tazo, dormindo' : 'Fazer carinho no Tazo', onPet)}>{tazo}</g>
      </g>

      {playmates.map(({ character, node }) => {
        const { transform, side, label } = PLAYMATE_SLOTS[character];
        return (
          <g key={character} transform={transform}>
            <g className={`guest-enter-${side}`}>
              <g {...tappable(label, () => onPlaymateTap(character))}>{node}</g>
            </g>
          </g>
        );
      })}

      {asleep && (
        <g className='blanket'>
          {/* Draped over him from the chest down, tucked in on the cushion. */}
          <path
            d='M112,192 Q150,182 188,192 Q196,212 204,232 Q150,244 96,232 Q104,212 112,192 Z'
            fill='#ead9c5'
            stroke='#111'
            strokeWidth={3.5}
            strokeLinejoin='round'
          />
          <path
            d='M128,188 Q124,212 120,238 M150,184 V241 M172,188 Q176,212 180,238'
            fill='none'
            stroke='#c56b7d'
            strokeWidth={5}
            opacity={0.7}
          />
          <g className='fill-foreground text-[18px] font-bold'>
            {['z', 'z', 'Z'].map((z, i) => (
              <text
                key={i}
                x={184 + i * 12}
                y={142 - i * 14}
                className='float-zzz'
                style={{ animationDelay: `${i * 0.7}s` }}
              >
                {z}
              </text>
            ))}
          </g>
        </g>
      )}

      {playmates.length > 0 && <Ball from={ballFrom} to={ballTo} />}
      {bubbles && <Bubbles />}
      {hearts && <Hearts />}
    </svg>
  );
}
