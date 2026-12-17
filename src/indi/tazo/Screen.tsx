import { clsx } from 'clsx';
import { useEffect, useState } from 'react';
import ActionButton from '../components/ActionButton';
import type { Arms, Eyes, Item, Mouth } from '../components/flork';
import { Lolo, Nana, Tazo } from '../components/flork';
import { KID_LINES, TAZO_LINES } from '../messages';
import { pick } from '../random';
import type { Sound } from '../sounds';
import { isSoundEnabled, kidSound, playSound, setSoundEnabled } from '../sounds';
import { shareWithWorker } from './reminders';
import RemindersButton from './RemindersButton';
import type { Playmate } from './Room';
import Room from './Room';
import type { Need, TazoState } from './state';
import {
  advance,
  change,
  daysTogether,
  load,
  LOW,
  lowestNeed,
  MISSED_AFTER,
  NEEDS,
  save,
} from './state';

type Action = 'eat' | 'play' | 'pet' | 'bath';
// A girl who came to play. `accessory` is Nana's dog-ear headband or Lolô's pacifier.
type Guest = Readonly<{ character: Playmate; accessory: boolean }>;
type Current = Readonly<{
  id: number;
  type: Action;
  item?: Item;
  playmates?: readonly Guest[];
}>;
type Speaker = 'tazo' | Playmate;
type Speech = Readonly<{ id: number; who: Speaker; text: string }>;

// Playing lasts two trips of the ball back and forth, 1.5 s each.
const DURATIONS: Record<Action, number> = { eat: 3000, play: 3000, pet: 2400, bath: 3500 };
const SPEECH_DURATION = 4500;
// A moment after arriving to play, one of the girls has something to say.
const PLAYMATE_LINE_DELAY = 1300;
// Tazo talks from the middle; the girls, from their side of the room.
const BUBBLE_POSITIONS: Record<Speaker, string> = {
  tazo: 'left-1/2 max-w-[80%] -translate-x-1/2',
  nana: 'left-[3%] max-w-[62%]',
  lolo: 'right-[3%] max-w-[62%]',
};
// With nothing going on and a need left unattended, he asks again after a while.
const NEED_REMINDER_DELAY = 20000;
const TICK = 60 * 1000;
const FULL = 90;
const TIRED = 15;
const NOT_SLEEPY = 90;

const METERS: Record<Need, { emoji: string; label: string }> = {
  belly: { emoji: '🍽️', label: 'Barriguinha' },
  energy: { emoji: '⚡', label: 'Energia' },
  joy: { emoji: '🎈', label: 'Alegria' },
  clean: { emoji: '🫧', label: 'Cheirinho' },
};

function greeting(saved: TazoState, state: TazoState): Speech {
  const need = lowestNeed(state);
  let lines: readonly string[] = TAZO_LINES.hello;
  if (state.asleep) lines = TAZO_LINES.asleep;
  else if (state.updatedAt - saved.updatedAt > MISSED_AFTER) lines = TAZO_LINES.missed;
  else if (need) lines = TAZO_LINES[need];
  return { id: 0, who: 'tazo', text: pick(lines) };
}

function start() {
  const saved = load();
  const state = advance(saved);
  return { state, speech: greeting(saved, state) };
}

function Meter({ need, value }: Readonly<{ need: Need; value: number }>) {
  const { emoji, label } = METERS[need];
  const percent = Math.round(value);
  const id = `meter-${need}`;
  return (
    <li className='flex flex-col gap-1'>
      <span id={id} className='flex items-center gap-1.5 font-semibold'>
        <span aria-hidden>{emoji}</span>
        {label}
      </span>
      <div
        role='meter'
        aria-labelledby={id}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${percent}%${value < LOW ? ', baixinho' : ''}`}
        className='border-primary bg-surface h-4 overflow-hidden rounded-full border-2'
      >
        <div
          className={clsx(
            'bg-primary h-full rounded-full transition-[width] duration-700',
            value < LOW && 'meter-low',
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </li>
  );
}

function together(days: number) {
  if (days === 0) return 'O Tazinho chegou hoje! 🐣';
  return `O Tazinho está com você há ${days} ${days === 1 ? 'dia' : 'dias'}. 🤍`;
}

export default function TazoScreen() {
  const [initial] = useState(start);
  const [taz, setTaz] = useState(initial.state);
  const [speech, setSpeech] = useState<Speech | null>(initial.speech);
  const [current, setCurrent] = useState<Current | null>(null);
  const [sound, setSound] = useState(isSoundEnabled);

  useEffect(() => {
    save(taz);
    void shareWithWorker(taz);
  }, [taz]);

  // Time keeps passing while the page is open, and while it sits in the background.
  useEffect(() => {
    const tick = () => setTaz((state) => advance(state));
    const interval = setInterval(tick, TICK);
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  useEffect(() => {
    if (!current) return;
    const timeout = setTimeout(() => setCurrent(null), DURATIONS[current.type]);
    return () => clearTimeout(timeout);
  }, [current]);

  useEffect(() => {
    if (!speech) return;
    const timeout = setTimeout(() => setSpeech(null), SPEECH_DURATION);
    return () => clearTimeout(timeout);
  }, [speech]);

  const need = lowestNeed(taz);

  useEffect(() => {
    if (!need || speech || current || taz.asleep) return;
    const timeout = setTimeout(
      () => setSpeech({ id: Date.now(), who: 'tazo', text: pick(TAZO_LINES[need]) }),
      NEED_REMINDER_DELAY,
    );
    return () => clearTimeout(timeout);
  }, [need, speech, current, taz.asleep]);

  useEffect(() => {
    const playmates = current?.playmates;
    if (!playmates?.length) return;
    const timeout = setTimeout(() => {
      const { character } = pick(playmates);
      sayKid(character, KID_LINES[character].ball);
    }, PLAYMATE_LINE_DELAY);
    return () => clearTimeout(timeout);
  }, [current]);

  function say(lines: readonly string[], sound?: Sound) {
    setSpeech((previous) => ({ id: Date.now(), who: 'tazo', text: pick(lines, previous?.text) }));
    if (sound) playSound(sound);
  }

  function sayKid(character: Playmate, lines: readonly string[]) {
    const text = pick(lines);
    setSpeech({ id: Date.now(), who: character, text });
    playSound(kidSound(character, text));
  }

  const act = (type: Action, delta: Parameters<typeof change>[1], extra?: Partial<Current>) => {
    setTaz((state) => change(advance(state), delta));
    setCurrent({ ...extra, id: Date.now(), type });
  };

  const eat = () => {
    if (taz.stats.belly >= FULL) return say(TAZO_LINES.full, 'pout');
    const item = pick(['acai', 'mug'] as const);
    act('eat', { belly: 35 }, { item });
    say(item === 'acai' ? TAZO_LINES.eatAcai : TAZO_LINES.eatCocoa, 'acai');
  };

  const play = () => {
    if (taz.stats.energy < TIRED) return say(TAZO_LINES.tired, 'pout');
    // Nana, Lolô or both come to play, as a surprise.
    const roll = Math.random();
    const nana: Guest = { character: 'nana', accessory: Math.random() < 0.5 };
    const lolo: Guest = { character: 'lolo', accessory: Math.random() < 0.4 };
    const playmates = roll < 0.4 ? [nana, lolo] : roll < 0.7 ? [nana] : [lolo];
    act('play', { joy: 30, energy: -10, belly: -5, clean: -5 }, { playmates });
    say(playmates.length > 1 ? TAZO_LINES.playMiddle : TAZO_LINES.play, 'jump');
  };

  const tapPlaymate = (character: Playmate) => sayKid(character, KID_LINES[character].any);

  const pet = () => {
    if (taz.asleep) return say(TAZO_LINES.asleep, 'boopTasso');
    act('pet', { joy: 12 });
    say(TAZO_LINES.pet, 'hug');
  };

  const bath = () => {
    act('bath', { clean: 100 });
    say(TAZO_LINES.bath, 'bath');
  };

  const toggleSleep = () => {
    if (!taz.asleep && taz.stats.energy >= NOT_SLEEPY) {
      return say(TAZO_LINES.notSleepy, 'pout');
    }
    setCurrent(null);
    setTaz((state) => ({ ...advance(state), asleep: !state.asleep }));
    say(taz.asleep ? TAZO_LINES.wake : TAZO_LINES.sleep, taz.asleep ? 'blanketOff' : 'blanketOn');
  };

  const toggleSound = () => {
    setSoundEnabled(!sound);
    setSound(!sound);
    playSound('toggle');
  };

  const type = current?.type;
  let arms: Arms = 'down';
  let eyes: Eyes = 'open';
  let mouth: Mouth = 'smile';
  let motion = 'flork-idle';
  if (taz.asleep) {
    eyes = 'closed';
    motion = 'flork-breathe';
  } else if (type === 'eat') {
    arms = 'hold';
    eyes = 'happy';
    mouth = 'grin';
    motion = 'flork-boop';
  } else if (type === 'play') {
    arms = 'up';
    eyes = 'happy';
    mouth = 'grin';
    motion = 'flork-jump';
  } else if (type === 'pet' || type === 'bath') {
    eyes = type === 'bath' ? 'closed' : 'happy';
    mouth = 'grin';
    motion = 'flork-giggle';
  } else if (need === 'belly') {
    mouth = 'open';
  } else if (need === 'energy') {
    eyes = 'sly';
  } else if (need === 'joy') {
    mouth = 'pout';
  } else if (need === 'clean') {
    mouth = 'flat';
  }

  const days = daysTogether(taz);

  return (
    <div className='mx-auto flex min-h-dvh max-w-xl flex-col gap-4 px-4 py-6'>
      <header className='relative'>
        <a
          href='#'
          aria-label='Voltar para o Cantinho'
          className='border-primary bg-surface text-primary focus-visible:outline-foreground absolute top-1/2 left-0 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border-2 text-xl font-bold focus-visible:outline-2 focus-visible:outline-offset-2'
        >
          <span aria-hidden>←</span>
        </a>
        <h1 tabIndex={-1} className='text-primary text-center text-2xl font-bold outline-none'>
          Tazinho
        </h1>
        <button
          type='button'
          aria-label='Som'
          aria-pressed={sound}
          onClick={toggleSound}
          className='border-primary bg-surface aria-pressed:bg-primary focus-visible:outline-foreground absolute top-1/2 right-0 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 text-xl focus-visible:outline-2 focus-visible:outline-offset-2'
        >
          <span aria-hidden>{sound ? '🔊' : '🔇'}</span>
        </button>
      </header>

      <main className='flex flex-col gap-4'>
        <div className='border-primary relative overflow-hidden rounded-3xl border-4'>
          <Room
            asleep={taz.asleep}
            hearts={type === 'pet'}
            bubbles={type === 'bath'}
            playmates={(type === 'play' ? (current?.playmates ?? []) : []).map(
              ({ character, accessory }, i) => ({
                character,
                node: (
                  // Jumping with arms up, a little out of step with each other.
                  <g
                    key={current?.id}
                    className='flork-jump'
                    style={{ animationDelay: `${0.15 + i * 0.2}s` }}
                  >
                    {character === 'nana' ? (
                      <Nana arms='up' eyes='happy' mouth='grin' dogEars={accessory} />
                    ) : (
                      <Lolo arms='up' eyes='happy' mouth='grin' pacifier={accessory} />
                    )}
                  </g>
                ),
              }),
            )}
            onPlaymateTap={tapPlaymate}
            smelly={!taz.asleep && type !== 'bath' && taz.stats.clean < LOW}
            onPet={pet}
            tazo={
              <g key={current?.id} className={motion}>
                <Tazo
                  arms={arms}
                  eyes={eyes}
                  mouth={mouth}
                  blush={type === 'pet'}
                  holding={type === 'eat' ? current?.item : undefined}
                />
              </g>
            }
          />

          <p aria-live='polite' className='pointer-events-none absolute inset-x-0 top-[3%]'>
            {speech && (
              <span
                key={speech.id}
                className={`speech-bubble absolute ${BUBBLE_POSITIONS[speech.who]} rounded-2xl border-2 border-[#111] bg-white px-3 py-1.5 text-center text-sm leading-snug font-semibold text-[#111] shadow-md sm:text-base`}
              >
                {speech.text}
              </span>
            )}
          </p>
        </div>

        <ul aria-label='Como o Tazo está' className='grid grid-cols-2 gap-x-4 gap-y-3'>
          {NEEDS.map((need) => (
            <Meter key={need} need={need} value={taz.stats[need]} />
          ))}
        </ul>

        <div role='group' aria-label='Cuidar do Tazo' className='grid grid-cols-3 gap-3'>
          <ActionButton emoji='🍇' label='Lanchinho' disabled={taz.asleep} onClick={eat} />
          <ActionButton emoji='⚽' label='Brincar' disabled={taz.asleep} onClick={play} />
          <ActionButton emoji='🤗' label='Carinho' disabled={taz.asleep} onClick={pet} />
          <ActionButton emoji='🛁' label='Banho' disabled={taz.asleep} onClick={bath} />
          <ActionButton
            emoji={taz.asleep ? '☀️' : '🌙'}
            label={taz.asleep ? 'Acordar' : 'Dormir'}
            pressed={taz.asleep}
            onClick={toggleSleep}
          />
          <ActionButton
            emoji='💬'
            label='Conversar'
            disabled={taz.asleep}
            onClick={() => say(TAZO_LINES.chat, 'boopTasso')}
          />
        </div>
      </main>

      <footer className='text-muted mt-auto flex flex-col gap-4 text-center text-sm'>
        <RemindersButton />
        <div>
          <p>{together(days)}</p>
          <p>Ele sente o tempo passar mesmo com o Cantinho fechado.</p>
        </div>
      </footer>
    </div>
  );
}
