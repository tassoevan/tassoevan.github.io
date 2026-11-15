import ExternalLink from '../../../components/ExternalLink';
import { getElement, getWikipediaUrl, MAX_ATOMIC_NUMBER } from '../elements';
import PieceToken from './PieceToken';

type DiscoveriesProps = Readonly<{ discovered: readonly number[] }>;

export default function Discoveries({ discovered }: DiscoveriesProps) {
  return (
    <section aria-labelledby='discoveries' className='flex flex-col gap-3'>
      <h2 id='discoveries' className='text-primary text-xl font-bold'>
        Você descobriu {discovered.length} de {MAX_ATOMIC_NUMBER} elementos
      </h2>
      <ul className='flex flex-wrap gap-2'>
        {discovered.map((atomicNumber) => {
          const element = getElement(atomicNumber);
          return (
            <li key={atomicNumber}>
              <ExternalLink
                href={getWikipediaUrl(element)}
                aria-label={`${element.name} (${element.symbol}, número atômico ${atomicNumber}), na Wikipédia`}
                title={element.name}
                className='block rounded-full focus-visible:outline-foreground focus-visible:outline-2 focus-visible:outline-offset-2'
              >
                <PieceToken
                  piece={{ id: atomicNumber, kind: 'atom', atomicNumber }}
                  size='1rem'
                  className='w-11 transition-transform hover:scale-110'
                />
              </ExternalLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
