import { clsx } from 'clsx';

export default function ActionButton({
  emoji,
  label,
  pressed,
  disabled,
  onClick,
}: Readonly<{
  emoji: string;
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}>) {
  return (
    <button
      type='button'
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={clsx(
        'flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 px-2 py-3 font-semibold transition active:scale-95',
        'border-primary text-primary bg-surface aria-pressed:bg-primary aria-pressed:text-background',
        'focus-visible:outline-foreground focus-visible:outline-2 focus-visible:outline-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
      )}
    >
      <span aria-hidden className='text-3xl'>
        {emoji}
      </span>
      {label}
    </button>
  );
}
