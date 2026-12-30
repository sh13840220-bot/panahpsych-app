import './polyfill.ts';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';

import './index.css';

const CHUNK_RELOAD_KEY = 'pnh_app_chunk_reload_at';

function recoverStaleChunk(): boolean {
  try {
    const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
    if (Date.now() - last < 30_000) return false;
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
  } catch {
    // proceed without sessionStorage
  }
  window.location.reload();
  return true;
}

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  recoverStaleChunk();
});

async function importWithRetry<T>(loader: () => Promise<T>, retries = 3): Promise<T> {
  const delays = [450, 1100, 2200];
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await loader();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((resolve) => window.setTimeout(resolve, delays[attempt] ?? 2200));
      }
    }
  }
  throw lastErr;
}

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
  try {
    const {default: App} = await importWithRetry(
      owner ? () => import('./Owner') : () => import('./App'),
    );
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  } catch {
    if (recoverStaleChunk()) return;
    const root = document.getElementById('root');
    if (root) {
      root.innerHTML =
        '<main dir="rtl" style="min-height:100vh;display:grid;place-items:center;padding:2rem;text-align:center;font-family:Tahoma,sans-serif">' +
        '<div><p style="margin-bottom:1rem">بارگذاری پنل با اختلال شبکه مواجه شد.</p>' +
        '<button type="button" onclick="location.reload()" style="background:#A3B69A;color:#20301E;border:0;border-radius:999px;padding:10px 22px;font-weight:700;cursor:pointer">تلاش مجدد</button></div></main>';
    }
  }
}
void mount();
