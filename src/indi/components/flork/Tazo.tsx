import type { Pose, Shape } from './Flork';
import Flork, { geometry } from './Flork';

// Tazo, the pocket Tasso: the same face (hair, beard and black rectangular glasses) on a
// chubbier, shorter bean, like a baby version of him, with a curl on top and mint pajamas.
const SHAPE: Shape = { width: 104, top: 40, eyeGap: 18, hugTo: 'left' };
const HAIR = '#2b1d16';

export default function Tazo(pose: Pose) {
  const { l, r, t, eyeY, eyeXs } = geometry(SHAPE);

  return (
    <Flork
      shape={SHAPE}
      restingBlush={0}
      {...pose}
      inside={
        <>
          {/* Mint pajamas with a little pink heart on the chest. */}
          <g>
            <path d={`M0,${t + 90} Q60,${t + 100} 120,${t + 90} V200 H0 Z`} fill='#a8d8c8' />
            <path d={`M44,${t + 113} c-7,-7 -5,-14 0,-10 c5,-4 7,3 0,10 z`} fill='#e85d9a' />
            {[t + 104, t + 116].map((y) => (
              <circle key={y} cx={72} cy={y} r={2.2} fill='#fff' stroke='#5f9e8c' strokeWidth={1} />
            ))}
          </g>
          {/* Same hair and full beard as Tasso's. */}
          <g fill={HAIR}>
            <path
              d={`M0,0 H120 V${t + 22} Q92,${t + 8} 60,${t + 12} Q30,${t + 14} 0,${t + 28} Z`}
            />
            <path
              d={`M0,${t + 46} Q${l + 12},${t + 50} ${l + 16},${t + 58} Q36,${t + 76} 60,${t + 76} Q84,${t + 76} ${r - 16},${t + 58} Q${r - 12},${t + 50} 120,${t + 46} V${t + 76} Q60,${t + 100} 0,${t + 76} Z`}
            />
            <path d={`M45,${t + 60} Q60,${t + 52} 75,${t + 60} Q60,${t + 57} 45,${t + 60} Z`} />
          </g>
        </>
      }
      overHead={
        // A baby curl sticking up from the top of his head.
        <path
          d={`M58,${t + 1} C54,${t - 12} 66,${t - 22} 72,${t - 14} C76,${t - 8} 68,${t - 4} 66,${t - 10}`}
          stroke={HAIR}
          strokeWidth={4}
        />
      }
      face={
        // Tasso's black rectangular glasses.
        <g strokeWidth={3}>
          <rect x={eyeXs[0] - 14} y={eyeY - 10} width={28} height={19} rx={4} />
          <rect x={eyeXs[1] - 14} y={eyeY - 10} width={28} height={19} rx={4} />
          <path d={`M${eyeXs[0] + 14},${eyeY - 3} Q60,${eyeY - 7} ${eyeXs[1] - 14},${eyeY - 3}`} />
        </g>
      }
    />
  );
}
