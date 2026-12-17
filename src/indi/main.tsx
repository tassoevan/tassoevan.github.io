import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import TazoScreen from './tazo/Screen.tsx';

const TAZO_HASH = '#tazo';
const TITLE = document.title;

// Tazo has a screen of his own at /indi/#tazo, so the back button returns to the sofa and
// the service worker keeps serving a single page.
function Root() {
  const [hash, setHash] = useState(() => location.hash);

  useEffect(() => {
    const onHashChange = () => {
      setHash(location.hash);
      window.scrollTo(0, 0);
      // Moves focus to the new screen's title, so screen readers announce the change.
      requestAnimationFrame(() => document.querySelector<HTMLElement>('h1')?.focus());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const tazo = hash === TAZO_HASH;
  useEffect(() => {
    document.title = tazo ? `Tazinho · ${TITLE}` : TITLE;
  }, [tazo]);

  return tazo ? <TazoScreen /> : <App />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);

// Lets the installed app open offline. Skipped in development, where caching would get in the way.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/indi/sw.js', { scope: '/indi/' });
}
