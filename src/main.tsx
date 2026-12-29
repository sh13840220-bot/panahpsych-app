import './polyfill.ts';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';

import './index.css';

async function mount() {
  const owner = window.location.hostname === 'admin.panahpsych.ir';
  if (owner) {
    for (const [rel, href] of [['manifest', '/owner.webmanifest'], ['apple-touch-icon', '/owner-icon.png']]) {
      const link = document.createElement('link');
      link.rel = rel;
      link.href = href;
      document.head.appendChild(link);
    }
  }
  const {default: App} = owner ? await import('./Owner') : await import('./App');
  createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
}
void mount();
