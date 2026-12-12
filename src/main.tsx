import './polyfill.ts';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';

import './index.css';

async function mount() {
  const owner = window.location.hostname === 'admin.panahpsych.ir';
  const {default: App} = owner ? await import('./Owner') : await import('./App');
  createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
}
void mount();
