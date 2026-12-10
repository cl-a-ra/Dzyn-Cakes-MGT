import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {applyPrefs} from './lib/ui';
import './index.css';

// Apply saved theme + text size before first paint (no flash).
applyPrefs();

createRoot(document.getElementById('root')!).render(<App />);

// Offline support: only register in production builds.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
