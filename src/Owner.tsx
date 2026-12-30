import { Suspense, lazy, useEffect, useState, type FormEvent } from 'react';
import { createClient } from '@supabase/supabase-js';
import { LogOut, Moon, Sun } from 'lucide-react';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './connection';
import './components/portal.css';
import { Alert, Button, Card, Field, Input } from './ui';

const Operations = lazy(() =>
  import('./components/Operations').then((m) => ({ default: m.Operations })),
);
const SupportTicketWidget = lazy(() =>
  import('./components/SupportTicketWidget').then((m) => ({ default: m.SupportTicketWidget })),
);

const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { storage: window.sessionStorage, storageKey: 'panah-owner', detectSessionInUrl: false },
});

export default function Owner() {
  const [light, setLight] = useState(localStorage.getItem('panah_theme') !== 'dark');
  const [granted, setGranted] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    document.documentElement.classList.toggle('light-theme', light);
    localStorage.setItem('panah_theme', light ? 'light' : 'dark');
  }, [light]);
  useEffect(() => {
    let mounted = true;
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_, session) => {
      if (!mounted) return;
      if (!session) {
        setGranted(false);
        setBusy(false);
        return;
      }
      const current = session.user.id;
      setTimeout(async () => {
        if (!mounted) return;
        const { data, error } = await client.rpc('panah_owner');
        const { data: now } = await client.auth.getSession();
        if (!mounted || now.session?.user.id !== current) return;
        if (error || data !== true) {
          setGranted(false);
          setError('ورود انجام نشد. اطلاعات حساب و دسترسی را بررسی کنید.');
          await client.auth.signOut({ scope: 'local' });
        } else {
          setGranted(true);
          setError('');
        }
        setBusy(false);
      }, 0);
    });
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      const { error } = await client.auth.signInWithPassword({
        email: String(form.get('email')).trim(),
        password: String(form.get('password')),
      });
      if (error) throw error;
    } catch {
      setError('ورود انجام نشد. اطلاعات حساب و اتصال را بررسی کنید.');
      setBusy(false);
    }
  }
  return (
    <div dir="rtl" className="min-h-screen bg-[var(--pnh-bg)] text-[var(--pnh-text)] pb-12">
      <div className="portal">
        <header className="bar">
          <div className="brand flex items-center">
            <img alt="پناه" src={'/assets/images/panah_logo_' + (light ? 'light' : 'dark') + '.webp?v=2'} />
            <span>{granted ? 'مدیریت پناه' : 'پناه'}</span>
          </div>
          <button className="switch" aria-label="تغییر رنگ" onClick={() => setLight(!light)}>
            {light ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          {granted && (
            <button
              onClick={async () => {
                setGranted(false);
                await client.auth.signOut({ scope: 'local' });
              }}
            >
              <LogOut size={17} />
              خروج
            </button>
          )}
        </header>
        <main className="mt-8">
          {granted ? (
            <Suspense
              fallback={
                <div className="py-16 text-center text-sm text-[var(--pnh-text-muted)]">
                  در حال بارگذاری پنل مدیریت…
                </div>
              }
            >
              <Operations client={client} />
            </Suspense>
          ) : (
            <Card variant="glass" padding="lg" className="max-w-md mx-auto mt-[8vh]">
              <form onSubmit={login} className="space-y-5">
                <h1 className="text-2xl font-extrabold text-[var(--pnh-text)]">ورود به پناه</h1>
                <Field label="ایمیل" htmlFor="owner-email">
                  <Input
                    id="owner-email"
                    dir="ltr"
                    autoComplete="username"
                    name="email"
                    type="email"
                    required
                  />
                </Field>
                <Field label="رمز عبور" htmlFor="owner-password">
                  <Input
                    id="owner-password"
                    dir="ltr"
                    autoComplete="current-password"
                    name="password"
                    type="password"
                    required
                  />
                </Field>
                {error && <Alert tone="error">{error}</Alert>}
                <Button type="submit" fullWidth size="lg" loading={busy}>
                  {busy ? 'در حال بررسی…' : 'ورود'}
                </Button>
              </form>
            </Card>
          )}
        </main>
      </div>
      <Suspense fallback={null}>
        <SupportTicketWidget client={client} source="admin" isAuthenticated={granted} />
      </Suspense>
    </div>
  );
}
