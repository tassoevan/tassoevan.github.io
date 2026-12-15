// Lets Tazo call her when he misses her, through Periodic Background Sync: Chrome on Android
// wakes the service worker now and then (at most about once a day, as the browser sees fit), and
// the worker (public/indi/sw.js) shows a notification if she has been away for a while. Only works
// with the Cantinho installed on the home screen; there is no server involved.
import { TAZO_LINES } from '../messages';
import type { TazoState } from './state';
import { MISSED_AFTER } from './state';

const TAG = 'tazo';
// The worker cannot read localStorage, so the page leaves what it needs in a cache. Keep these in
// step with sw.js.
const STATE_CACHE = 'tazo';
const STATE_URL = '/indi/tazo-state';
// Asks the browser for twice a day at most; in practice it decides, usually less often.
const MIN_INTERVAL = 12 * 60 * 60 * 1000;

export type Reminders = 'unsupported' | 'off' | 'on' | 'install' | 'denied';

// Missing from the DOM typings.
type PeriodicSyncManager = Readonly<{
  register: (tag: string, options?: { minInterval?: number }) => Promise<void>;
  unregister: (tag: string) => Promise<void>;
  getTags: () => Promise<string[]>;
}>;
type Registration = ServiceWorkerRegistration & { periodicSync: PeriodicSyncManager };

// The service worker is only registered in production builds.
function supported() {
  return (
    import.meta.env.PROD &&
    'serviceWorker' in navigator &&
    'Notification' in window &&
    'periodicSync' in ServiceWorkerRegistration.prototype
  );
}

const registration = () => navigator.serviceWorker.ready as Promise<Registration>;

export async function remindersStatus(): Promise<Reminders> {
  if (!supported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission !== 'granted') return 'off';
  try {
    const tags = await (await registration()).periodicSync.getTags();
    return tags.includes(TAG) ? 'on' : 'off';
  } catch {
    return 'off';
  }
}

// Must run from a tap, since it asks for permission to notify.
export async function enableReminders(): Promise<Reminders> {
  if (!supported()) return 'unsupported';
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off';
  try {
    // Chrome grants this on its own, but only to installed apps.
    const { state } = await navigator.permissions.query({
      name: 'periodic-background-sync' as PermissionName,
    });
    if (state !== 'granted') return 'install';
    await (await registration()).periodicSync.register(TAG, { minInterval: MIN_INTERVAL });
    return 'on';
  } catch {
    return 'install';
  }
}

export async function disableReminders(): Promise<Reminders> {
  try {
    await (await registration()).periodicSync.unregister(TAG);
  } catch {
    // Nothing registered.
  }
  return 'off';
}

// Leaves the worker the time of her last visit and what he may say.
export async function shareWithWorker({ updatedAt }: TazoState) {
  if (!('caches' in window)) return;
  try {
    const cache = await caches.open(STATE_CACHE);
    await cache.put(
      STATE_URL,
      Response.json({ updatedAt, missedAfter: MISSED_AFTER, lines: TAZO_LINES.notify }),
    );
  } catch {
    // Without the cache he just stays quiet.
  }
}
