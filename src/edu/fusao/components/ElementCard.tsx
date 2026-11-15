import ExternalLink from '../../../components/ExternalLink';
import { getElement, getPeriod, getWikipediaUrl } from '../elements';
import { FACTS } from '../facts';
import type { Piece } from '../game';
import PieceToken from './PieceToken';

type ElementCardProps = Readonly<{ piece: Piece }>;

export default function ElementCard({ piece }: ElementCardProps) {
  if (piece.kind === 'fusion') {
    return (
      <div className='flex items-center gap-4'>
        <PieceToken piece={piece} size='1.5rem' className='w-16 shrink-0' />
        <p>
          <strong>Peça de fusão.</strong> Coloque entre dois átomos iguais para formar o elemento
          seguinte da tabela periódica.
        </p>
      </div>
    );
  }

  const element = getElement(piece.atomicNumber);
  const fact = FACTS[element.number];

  return (
    <div className='flex flex-col gap-3'>
      <div className='flex items-center gap-4'>
        <PieceToken piece={piece} size='1.5rem' className='w-16 shrink-0' />
        <div className='flex flex-col gap-1'>
          <dl className='grid grid-cols-[auto_1fr] gap-x-3'>
            <dt className='text-muted'>Elemento</dt>
            <dd className='font-semibold'>{element.name}</dd>
            <dt className='text-muted'>Símbolo</dt>
            <dd>{element.symbol}</dd>
            <dt className='text-muted'>Número atômico</dt>
            <dd>{element.number}</dd>
            <dt className='text-muted'>Período</dt>
            <dd>{getPeriod(element.number)}º</dd>
          </dl>
          <p>
            <ExternalLink href={getWikipediaUrl(element)}>Saiba mais na Wikipédia</ExternalLink>
          </p>
        </div>
      </div>
      {fact && (
        <p className='bg-surface rounded-lg p-3'>
          <strong>Curiosidade:</strong> {fact}
        </p>
      )}
    </div>
  );
}
