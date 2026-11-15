import { clsx } from 'clsx';
import type { ComponentProps } from 'react';
import { useEffect, useRef, useState } from 'react';
import Link from '../../components/Link';
import Discoveries from './components/Discoveries';
import ElementCard from './components/ElementCard';
import PieceToken, { describePiece } from './components/PieceToken';
import Ring from './components/Ring';
import { getElement } from './elements';
import type { GameAction, GameState } from './game';
import { createInitialState, gameReducer, RING_CAPACITY } from './game';
import type { Progress } from './storage';
import { loadProgress, saveProgress } from './storage';

// How long each step of a move (placing a piece, then every fusion) stays on screen. Pieces take
// a little less than this to move, in the board's transitions.
const STEP_DURATION = 350;

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function newSeed() {
  return Math.floor(Math.random() * 2 ** 32);
}

// `filled` picks the colors here, instead of overriding them through `className`: two utilities for
// the same property (say, `text-primary` and `text-background`) would both apply, and whichever
// Tailwind emits last would win.
function Button({
  filled = false,
  className,
  ...props
}: Readonly<ComponentProps<'button'> & { filled?: boolean }>) {
  return (
    <button
      type='button'
      {...props}
      className={clsx(
        'border-primary cursor-pointer rounded-lg border-2 px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50',
        'focus-visible:outline-foreground focus-visible:outline-2 focus-visible:outline-offset-2',
        filled ? 'bg-primary text-background' : 'text-primary',
        className,
      )}
    />
  );
}

function Stat({ label, value }: Readonly<{ label: string; value: string | number }>) {
  return (
    <div className='bg-surface flex flex-col rounded-lg px-3 py-2'>
      <dt className='text-muted text-sm'>{label}</dt>
      <dd className='text-xl font-bold tabular-nums'>{value}</dd>
    </div>
  );
}

function describeMove(state: GameState, newlyDiscovered: readonly number[]) {
  const messages = state.lastFusions.map(({ atomicNumber, chain, points }) => {
    const { name, symbol } = getElement(atomicNumber);
    const prefix = chain > 1 ? `Reação em cadeia ×${chain}:` : 'Fusão!';
    return `${prefix} formou ${name} (${symbol}), +${points} pontos.`;
  });
  for (const atomicNumber of newlyDiscovered) {
    messages.push(`Novo elemento descoberto: ${getElement(atomicNumber).name}!`);
  }
  if (state.phase === 'over') messages.push(`Fim de jogo, com ${state.score} pontos.`);
  return messages.join(' ');
}

export default function Game() {
  const [state, setState] = useState(() => createInitialState(newSeed()));
  const [progress, setProgress] = useState<Progress>(() => {
    const saved = loadProgress();
    return { ...saved, discovered: [...new Set([...saved.discovered, ...state.seen])] };
  });
  const [message, setMessage] = useState('');
  // While a move plays out, the index of the step on screen (see `GameState.lastSteps`).
  const [step, setStep] = useState<number>();
  // Changes on every new game, so the board starts over instead of animating from the last one.
  const [round, setRound] = useState(0);
  // The heaviest element formed by fusion in the latest move that had one, to show what it is.
  const [lastFormed, setLastFormed] = useState<number>();
  const timers = useRef<number[]>([]);

  const stopAnimation = () => {
    for (const timer of timers.current) window.clearTimeout(timer);
    timers.current = [];
    setStep(undefined);
  };

  useEffect(() => stopAnimation, []);

  const playMove = (steps: number, onDone: () => void) => {
    if (prefersReducedMotion()) return onDone();
    setStep(0);
    timers.current = Array.from({ length: steps }, (_, i) =>
      window.setTimeout(
        () => {
          if (i + 1 < steps) return setStep(i + 1);
          setStep(undefined);
          onDone();
        },
        STEP_DURATION * (i + 1),
      ),
    );
  };

  const dispatch = (action: GameAction) => {
    if (step !== undefined && action.type !== 'restart') return;
    const next = gameReducer(state, action);
    if (next === state) return;

    const known = new Set(progress.discovered);
    const newlyDiscovered = next.seen.filter((n) => !known.has(n));
    const updated: Progress = {
      bestScore: Math.max(progress.bestScore, next.score),
      discovered: [...known, ...newlyDiscovered].sort((a, b) => a - b),
    };

    setState(next);
    setProgress(updated);
    saveProgress(updated);
    setMessage('');

    if (action.type === 'restart') {
      stopAnimation();
      setRound(round + 1);
      setLastFormed(undefined);
    } else if (action.type === 'place') {
      playMove(next.lastSteps.length, () => {
        setMessage(describeMove(next, newlyDiscovered));
        if (next.lastFusions.length > 0) {
          setLastFormed(Math.max(...next.lastFusions.map((fusion) => fusion.atomicNumber)));
        }
      });
    }
  };

  const animating = step !== undefined;
  const shownStep = animating ? state.lastSteps[step] : undefined;
  // Each burst plays once, when its atom first shows up; it stays mounted (and invisible) until the
  // next move, so it isn't cut short when the animation ends.
  const bursts = new Map(
    state.lastSteps.flatMap(({ formed }) => (formed ? [[formed.id, formed.chain] as const] : [])),
  );

  const highest = Math.max(
    ...state.ring.map((piece) => (piece.kind === 'atom' ? piece.atomicNumber : 0)),
    ...state.lastFusions.map((fusion) => fusion.atomicNumber),
    0,
  );

  const gameOver = (
    <div className='bg-surface flex flex-col items-center gap-2 rounded-2xl p-4 text-center shadow-lg'>
      <p className='text-lg font-bold'>Fim de jogo!</p>
      <p>
        {state.score} pontos
        {state.score > 0 && state.score >= progress.bestScore && ' (recorde!)'}
      </p>
      <Button filled onClick={() => dispatch({ type: 'restart', seed: newSeed() })}>
        Jogar de novo
      </Button>
    </div>
  );

  return (
    <div className='mx-auto flex min-h-screen max-w-5xl flex-col gap-8 p-4 sm:p-8'>
      <header className='flex flex-col gap-2'>
        <p>
          <Link href='/edu/'>← Ciências da Natureza</Link>
        </p>
        <h1 className='text-primary text-4xl font-bold'>Fusão</h1>
        <p>Junte átomos iguais e descubra os elementos da tabela periódica.</p>
      </header>

      <main className='grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]'>
        <section aria-labelledby='board' className='flex flex-col gap-4'>
          <h2 id='board' className='sr-only'>
            Tabuleiro
          </h2>

          <dl className='grid grid-cols-3 gap-2'>
            <Stat label='Pontos' value={state.score} />
            <Stat label='Recorde' value={progress.bestScore} />
            <Stat label='No anel' value={`${state.ring.length}/${RING_CAPACITY}`} />
          </dl>

          <p aria-live='polite' className='min-h-12 text-center font-semibold'>
            {message}
          </p>

          <Ring
            key={round}
            ring={shownStep?.ring ?? state.ring}
            center={animating ? undefined : state.current}
            merge={shownStep?.merge}
            bursts={bursts}
            interactive={!animating && state.phase === 'playing'}
            nearlyFull={state.ring.length >= RING_CAPACITY - 3}
            onPlace={(gap) => dispatch({ type: 'place', gap })}
            overlay={!animating && state.phase === 'over' ? gameOver : undefined}
          />

          <p className='text-muted text-center text-sm'>
            Arraste a peça do centro até o anel, ou toque no anel onde quer colocá-la.
          </p>

          <div className='flex flex-wrap items-center justify-center gap-4'>
            <div className='flex items-center gap-2'>
              <span className='text-muted'>Reserva:</span>
              {state.held ? (
                <PieceToken piece={state.held} size='1rem' className='w-11' />
              ) : (
                <span
                  aria-hidden
                  className='border-muted/60 size-11 rounded-full border-2 border-dashed'
                />
              )}
              <span className='sr-only'>{state.held ? describePiece(state.held) : 'vazia'}</span>
            </div>
            <Button
              disabled={animating || state.phase !== 'playing' || !state.canHold}
              onClick={() => dispatch({ type: 'hold' })}
            >
              {state.held ? 'Trocar com a reserva' : 'Guardar na reserva'}
            </Button>
            <Button onClick={() => dispatch({ type: 'restart', seed: newSeed() })}>
              Recomeçar
            </Button>
          </div>
        </section>

        <aside className='flex flex-col gap-8'>
          <section aria-labelledby='current' className='flex flex-col gap-3'>
            <h2 id='current' className='text-primary text-xl font-bold'>
              Peça do centro
            </h2>
            <ElementCard piece={state.current} />
            {highest > 0 && (
              <p className='text-muted'>Elemento mais pesado no anel: {getElement(highest).name}</p>
            )}
          </section>

          {lastFormed !== undefined && (
            <section aria-labelledby='last-fusion' className='flex flex-col gap-3'>
              <h2 id='last-fusion' className='text-primary text-xl font-bold'>
                Última fusão
              </h2>
              <ElementCard piece={{ id: -1, kind: 'atom', atomicNumber: lastFormed }} />
            </section>
          )}

          <section aria-labelledby='how-to-play' className='flex flex-col gap-3'>
            <h2 id='how-to-play' className='text-primary text-xl font-bold'>
              Como jogar
            </h2>
            <ul className='flex list-disc flex-col gap-2 pl-5'>
              <li>
                Arraste a peça do centro até o anel (ou toque no anel) para colocá-la entre dois
                átomos. No teclado, use Tab para chegar ao anel, as setas para escolher a posição e
                Enter para colocar.
              </li>
              <li>
                A peça <strong>+</strong> funde os átomos iguais dos dois lados e forma o elemento
                seguinte da tabela periódica. Se o novo átomo ficar entre outros dois iguais, a
                fusão continua em cadeia e vale mais pontos.
              </li>
              <li>Use a reserva para guardar uma peça e trocá-la depois (uma vez por jogada).</li>
              <li>Se o anel chegar a {RING_CAPACITY} peças, o jogo acaba.</li>
            </ul>
          </section>

          <Discoveries discovered={progress.discovered} />
        </aside>
      </main>

      <footer className='text-muted border-t pt-4 text-sm'>
        <p>
          Isto é um jogo: a regra de juntar dois átomos iguais para obter o elemento seguinte foi
          inventada para a brincadeira. Na natureza, os elementos químicos se formam por processos
          nucleares, como a fusão no interior das estrelas, que seguem outras regras. O recorde e os
          elementos descobertos ficam guardados só neste navegador.
        </p>
      </footer>
    </div>
  );
}
