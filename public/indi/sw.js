// Keeps the cantinho working offline. The page comes from the network first, so updates show up
// right away, falling back to the cached copy. Build assets have hashed names and never change,
// so they come from the cache first; the app's own files are refreshed in the background.
const CACHE = 'cantinho-v1';
// Left by the page (src/indi/tazo/reminders.ts) for Tazo's reminders. Not a copy of any
// request, so it survives the cleanup on activate.
const STATE_CACHE = 'tazo';
const STATE_URL = '/indi/tazo-state';
// He only calls during the day, by her clock.
const AWAKE_FROM = 9;
const AWAKE_UNTIL = 21;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE && key !== STATE_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') event.respondWith(networkFirst(request));
  else if (url.pathname.startsWith('/assets/')) event.respondWith(cacheFirst(request));
  else if (url.pathname.startsWith('/indi/')) event.respondWith(staleWhileRevalidate(request));
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = (await cache.match(request)) ?? (await cache.match('/indi/'));
    if (cached) return cached;
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const refresh = fetch(request).then(async (response) => {
    if (response.ok) await cache.put(request, response.clone());
    return response;
  });
  if (!cached) return refresh;
  refresh.catch(() => {});
  return cached;
}

// Chrome wakes the worker now and then (Periodic Background Sync, installed app on Android only).
// If she has been away for a while, Tazo calls her, once per absence.
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'tazo') event.waitUntil(remind());
});

async function remind() {
  const hour = new Date().getHours();
  if (hour < AWAKE_FROM || hour >= AWAKE_UNTIL) return;

  const cache = await caches.open(STATE_CACHE);
  const response = await cache.match(STATE_URL);
  if (!response) return;
  const state = await response.json();
  const { updatedAt, missedAfter, lines, notifiedAt } = state;
  if (Date.now() - updatedAt < missedAfter) return;
  if (notifiedAt && notifiedAt > updatedAt) return;

  // No need to call while she is looking at the Cantinho.
  const windows = await self.clients.matchAll({ type: 'window' });
  if (windows.some((client) => client.visibilityState === 'visible')) return;

  await self.registration.showNotification('Tazinho', {
    body: lines[Math.floor(Math.random() * lines.length)],
    icon: '/indi/icon-192.png',
    tag: 'tazo',
    lang: 'pt-BR',
  });
  await cache.put(STATE_URL, Response.json({ ...state, notifiedAt: Date.now() }));
}

// Tapping the notification opens Tazo, in the Cantinho already open if there is one.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(openTazo());
});

async function openTazo() {
  const url = new URL('/indi/#tazo', self.location.origin).href;
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const open = windows.find((client) => new URL(client.url).pathname.startsWith('/indi/'));
  if (!open) return self.clients.openWindow(url);
  await open.focus();
  if (open.url !== url) await open.navigate(url);
}
