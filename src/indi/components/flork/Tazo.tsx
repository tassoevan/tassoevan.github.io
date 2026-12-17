import type { Pose, Shape } from './Flork';
import Flork, { geometry } from './Flork';

// Tazo, the pocket Tasso: a chubbier, shorter bean, like a baby version of him. He keeps the
// glasses (round ones) and a hint of the beard (just stubble), and has a curl on top of his head.
const SHAPE: Shape = { width: 104, top: 40, eyeGap: 18, hugTo: 'left' };
const HAIR = '#2b1d16';
// Dots below the mouth, clear of it even when he grins: [x, y from the top of the head].
const STUBBLE: readonly (readonly [number, number])[] = [
  [40, 78],
  [46, 84],
  [53, 87],
  [60, 88],
  [67, 87],
  [74, 84],
  [80, 78],
  [50, 92],
  [57, 94],
  [63, 94],
  [70, 92],
];

export default function Tazo(pose: Pose) {
  const { t, eyeY, eyeXs } = geometry(SHAPE);

  return (
    <Flork
      shape={SHAPE}
      {...pose}
      inside={
        <>
          {/* Mint pajamas with a little pink heart on the chest. */}
          <g>
            <path d={`M0,${t + 90} Q60,${t + 100} 120,${t + 90} V200 H0 Z`} fill='#a8d8c8' />
            <path
              d={`M0,${t + 90} Q60,${t + 100} 120,${t + 90}`}
              stroke='#5f9e8c'
              strokeWidth={3}
            />
            <path d={`M44,${t + 113} c-7,-7 -5,-14 0,-10 c5,-4 7,3 0,10 z`} fill='#e85d9a' />
            {[t + 104, t + 116].map((y) => (
              <circle key={y} cx={72} cy={y} r={2.2} fill='#fff' stroke='#5f9e8c' strokeWidth={1} />
            ))}
          </g>
          <g fill={HAIR}>
            {/* Short hair, lower on the forehead than his. */}
            <path
              d={`M0,0 H120 V${t + 24} Q90,${t + 14} 60,${t + 18} Q30,${t + 14} 0,${t + 24} Z`}
            />
          </g>
          {/* Stubble along the chin, a nod to his beard. */}
          <g fill='#8a6f63'>
            {STUBBLE.map(([x, y]) => (
              <circle key={`${x}${y}`} cx={x} cy={t + y} r={1.3} />
            ))}
          </g>
        </>
      }
      overHead={
        // A curl sticking up from the top of his head.
        <path
          d={`M58,${t + 1} C54,${t - 12} 66,${t - 22} 72,${t - 14} C76,${t - 8} 68,${t - 4} 66,${t - 10}`}
          stroke={HAIR}
          strokeWidth={4}
        />
      }
      face={
        // Round glasses, a little big for his face.
        <g strokeWidth={3}>
          <circle cx={eyeXs[0]} cy={eyeY} r={12} />
          <circle cx={eyeXs[1]} cy={eyeY} r={12} />
          <path d={`M${eyeXs[0] + 12},${eyeY - 2} Q60,${eyeY - 7} ${eyeXs[1] - 12},${eyeY - 2}`} />
        </g>
      }
    />
  );
}
