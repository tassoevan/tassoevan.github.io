import { useEffect, useState } from 'react';
import type { Reminders } from './reminders';
import { disableReminders, enableReminders, remindersStatus } from './reminders';

const STATUS: Record<Exclude<Reminders, 'unsupported'>, string> = {
  off: 'Ele pode te chamar quando sentir saudade.',
  on: 'Quando você sumir por um tempinho, ele te chama, só durante o dia.',
  install: 'Para ele poder te chamar, coloque o Cantinho na tela inicial.',
  denied: 'As notificações estão bloqueadas. Dá para liberar nas configurações do Chrome.',
};

// Turns Tazo's reminders on and off. Shown only where they can work (Chrome on Android).
export default function RemindersButton() {
  const [status, setStatus] = useState<Reminders | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void remindersStatus().then(setStatus);
  }, []);

  if (!status || status === 'unsupported') return null;

  const on = status === 'on';
  const toggle = async () => {
    setBusy(true);
    try {
      setStatus(await (on ? disableReminders() : enableReminders()));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className='flex flex-col items-center gap-2'>
      <button
        type='button'
        aria-pressed={on}
        aria-describedby='reminders-status'
        disabled={busy || status === 'denied'}
        onClick={() => void toggle()}
        className='border-primary text-primary bg-surface aria-pressed:bg-primary aria-pressed:text-background focus-visible:outline-foreground flex cursor-pointer items-center gap-2 rounded-full border-2 px-4 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50'
      >
        <span aria-hidden>{on ? '🔔' : '🔕'}</span>
        Avisos do Tazinho
      </button>
      <p id='reminders-status' aria-live='polite'>
        {STATUS[status]}
      </p>
    </div>
  );
}
