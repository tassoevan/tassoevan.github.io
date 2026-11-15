import { clsx } from 'clsx';
import type { CSSProperties } from 'react';
import { getElement } from '../elements';
import type { Piece } from '../game';

const ATOM_CLASSES = [
  'bg-atom-0',
  'bg-atom-1',
  'bg-atom-2',
  'bg-atom-3',
  'bg-atom-4',
  'bg-atom-5',
  'bg-atom-6',
  'bg-atom-7',
  'bg-atom-8',
  'bg-atom-9',
  'bg-atom-10',
  'bg-atom-11',
] as const;

// Each atomic number steps 5 colors ahead (150° of hue), so neighbors in the periodic table, the
// ones that meet most often in the ring, never look alike. Colors only repeat every 12 elements.
export function atomClass(atomicNumber: number) {
  return ATOM_CLASSES[((atomicNumber - 1) * 5) % ATOM_CLASSES.length];
}

export function describePiece(piece: Piece) {
  if (piece.kind === 'fusion') return 'peça de fusão';
  const element = getElement(piece.atomicNumber);
  return `${element.name} (${element.symbol}, número atômico ${element.number})`;
}

type PieceTokenProps = Readonly<{
  piece: Piece;
  // Font size of the symbol, in any CSS unit; everything else scales with it.
  size: string;
  className?: string;
  style?: CSSProperties;
}>;

// The round token for a piece. It is decorative: whoever uses it describes the piece in text.
export default function PieceToken({ piece, size, className, style }: PieceTokenProps) {
  const isAtom = piece.kind === 'atom';

  return (
    <span
      aria-hidden
      style={{ fontSize: size, ...style }}
      className={clsx(
        'flex aspect-square flex-col items-center justify-center rounded-full leading-none font-bold shadow-md select-none',
        'dark:ring-orochimaru/70 dark:ring-1',
        isAtom && ['text-white', atomClass(piece.atomicNumber)],
        !isAtom && 'bg-fieldpoppy text-asphalt',
        className,
      )}
    >
      {isAtom ? (
        <>
          <span className='text-[0.5em] font-semibold opacity-90'>{piece.atomicNumber}</span>
          <span>{getElement(piece.atomicNumber).symbol}</span>
        </>
      ) : (
        <span className='text-[1.6em]'>+</span>
      )}
    </span>
  );
}
