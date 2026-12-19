import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Bug,
  CalendarCheck2,
  GraduationCap,
  LogOut,
  Moon,
  Sun,
  UserRound,
  UsersRound,
  Wallet,
} from 'lucide-react';
import type { Appointment, AppointmentStatus } from '../types';
import { fa, labels } from '../visitSchedule';
import { Rates } from './Rates';
import { AvailabilityView } from './AvailabilityView';
import './portal.css';
import { Profile, Bank, type Account } from './Account';
import { BugReportModal } from './BugReportModal';
import { enableTherapistWebPush, isPushSupported } from '../lib/webPush';
import { StatusPill } from '../ui';

const sections = [
  ['profile', 'پروفایل', UserRound, 'عکس و اطلاعات حرفه‌ای'],
  ['finance', 'امور مالی', Wallet, 'شبا و تعرفهٔ جلسات'],
  ['schedule', 'نوبت‌دهی', CalendarCheck2, 'رزروها و ساعت‌های کاری'],
  ['education', 'فعالیت آموزشی', GraduationCap, ''],
  ['research', 'پژوهش', BookOpen, ''],
  ['clients', 'مراجعین', UsersRound, 'سوابق و یادداشت‌ها'],
] as const;
const statusText = {
  confirmed: 'تأیید شده',
  pending: 'در انتظار تأیید',
  completed: 'برگزار شده',
  canceled: 'لغو شده',
};
interface Props {
  client: SupabaseClient;
  name: string;
  email: string;
  theme: 'light' | 'dark';
  toggle: () => void;
  logout: () => void;
  appointments: Appointment[];
  ready: boolean;
  onComplete: (complete: boolean) => void;
  message: string;
  dismiss: () => void;
  notes: (a: Appointment) => void;
  start: (a: Appointment) => void;
  update: (id: string, status: AppointmentStatus) => void;
}
function current() {
  const key = new URLSearchParams(location.search).get('section');
  return sections.find(([id, , , hint]) => id === key && hint);
}
export function Portal(props: Props) {
  const { client, name, email, theme, toggle, logout } = props;
  const [page, setPage] = useState(current);
  const [account, setAccount] = useState<Account | null>(null);
  const [attempt, retry] = useState(0);
  const [failed, setFailed] = useState(false);
  const [bugOpen, setBugOpen] = useState(false);
  const [pushState, setPushState] = useState<'idle' | 'granted' | 'denied'>(() =>
    isPushSupported() && Notification.permission === 'granted' ? 'granted' : 'idle',
  );
  useEffect(() => {
    let active = true;
    setFailed(false);
    client.rpc('therapist_home').then(({ data, error }) => {
      if (!active) return;
      if (error || !data) {
        setFailed(true);
        return;
      }
      setAccount(data);
      props.onComplete(data.complete);
    });
    return () => {
      active = false;
    };
  }, [client, attempt]);
  function saved(a: Account) {
    if (!account?.complete && a.complete) go();
    props.onComplete(a.complete);
    setAccount(a);
  }
  useEffect(() => {
    function back() {
      setPage(current());
    }
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);
  function go(id?: string) {
    history.pushState(
      null,
      '',
      location.pathname + (id ? '?section=' + id : ''),
    );
    setPage(current());
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>('.portal main')?.focus();
  }
  const light = theme === 'light';
  return (
    <div className="portal">
      <header className="bar">
        <button className="brand" onClick={() => go()} aria-label="خانه پناه">
          <img
            src={'/assets/images/panah_logo_' + theme + '.webp'}
            alt="پناه"
          />
          پنل درمانگران
        </button>
        <button
          className="switch"
          aria-label={light ? 'حالت شب' : 'حالت روز'}
          onClick={toggle}
        >
          {light ? <Moon size={19} /> : <Sun size={19} />}
        </button>
        <button onClick={logout}>
          <LogOut size={17} />
          خروج
        </button>
      </header>
      <main tabIndex={-1}>
        {failed ? (
          <section className="sheet">
            <p role="alert">اطلاعات حساب دریافت نشد.</p>
            <button onClick={() => retry(attempt + 1)}>تلاش دوباره</button>
          </section>
        ) : !account ? (
          <p role="status">در حال دریافت اطلاعات…</p>
        ) : (
          <>
            {!account.complete ? (
              <>
                <div className="heading">
                  <h1>تکمیل پروفایل درمانگر</h1>
                </div>
                <p className="mb-5">
                  اطلاعات فرم را بررسی کن، موارد خالی را بنویس و برای ورود به
                  پنل عکس خودت را ثبت کن.
                </p>
                <Profile
                  client={client}
                  account={account}
                  onSaved={saved}
                  name={name}
                  email={email}
                />
              </>
            ) : !page ? (
              <>
                <div className="welcome">
                  <h1>سلام، {name}</h1>
                  <time>
                    {new Date().toLocaleDateString('fa-IR', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      timeZone: 'Asia/Tehran',
                    })}
                  </time>
                </div>
                <nav className="tiles" aria-label="بخش‌های پنل">
                  {sections.map(([key, title, Icon, hint]) => (
                    <button key={key} disabled={!hint} onClick={() => go(key)}>
                      <span className="emblem">
                        <Icon size={34} strokeWidth={1.55} />
                      </span>
                      <strong>{title}</strong>
                      {hint ? (
                        <>
                          <small>{hint}</small>
                          <ArrowLeft className="arrow" size={21} />
                        </>
                      ) : (
                        <small>به‌زودی</small>
                      )}
                    </button>
                  ))}
                </nav>
              </>
            ) : (
              <>
                <div className="heading">
                  <h1>{page[1]}</h1>
                  <button onClick={() => go()}>
                    <ArrowRight size={17} />
                    بازگشت به خانه
                  </button>
                </div>
                {page[0] === 'profile' && (
                  <Profile
                    client={client}
                    account={account}
                    onSaved={saved}
                    name={name}
                    email={email}
                  />
                )}
                {page[0] === 'finance' && (
                  <>
                    <Bank client={client} account={account} onSaved={saved} />
                    <Rates client={client} />
                  </>
                )}
                {(page[0] === 'schedule' || page[0] === 'clients') && (
                  <div key={page[0]}>
                    <Records {...props} clients={page[0] === 'clients'} />
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>
      <footer className="mt-10 pt-4 border-t border-[var(--pnh-divider)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--pnh-text-muted)]">
        <span>پنل درمانگران پناه</span>
        <div className="flex flex-wrap items-center gap-2">
          {isPushSupported() && (
            <button
              type="button"
              disabled={pushState === 'granted'}
              onClick={async () => {
                const res = await enableTherapistWebPush(client);
                if (res.ok) setPushState('granted');
                else if (res.status === 'denied') setPushState('denied');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--pnh-radius-pill)] border border-[var(--pnh-border)] bg-[var(--pnh-surface)] text-[var(--pnh-text)] hover:border-[var(--pnh-primary)] transition-colors cursor-pointer disabled:opacity-70"
            >
              <Bell size={14} aria-hidden="true" />
              <span>
                {pushState === 'granted'
                  ? 'اعلان‌ها فعال است'
                  : pushState === 'denied'
                    ? 'اعلان مسدود شده'
                    : 'فعال‌سازی اعلان‌ها'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setBugOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--pnh-radius-pill)] border border-[var(--pnh-border)] bg-[var(--pnh-surface)] text-[var(--pnh-text)] hover:border-[var(--pnh-primary)] transition-colors cursor-pointer"
          >
            <Bug size={14} aria-hidden="true" />
            <span>گزارش باگ</span>
          </button>
        </div>
      </footer>
      <BugReportModal
        client={client}
        open={bugOpen}
        onClose={() => setBugOpen(false)}
        defaultContact={email}
      />
    </div>
  );
}

function Records({
  clients,
  appointments,
  client,
  ready,
  message,
  dismiss,
  update,
  notes,
  start,
}: Props & { clients: boolean }) {
  const [planner, setPlanner] = useState(false);
  const [query, setQuery] = useState('');
  const [past, setPast] = useState(false);
  const matches = appointments.filter((a) =>
    (a.clientName || 'مراجع').includes(query.trim()),
  );
  const people = new Map(matches.map((a) => [a.clientId, a.clientName]));
  const rows = matches.filter(
    (a) =>
      (['completed', 'canceled'].includes(a.status) ||
        Date.parse(a.startsAt!) + a.durationMinutes * 60000 < Date.now()) ===
      past,
  );
  function session(a: Appointment) {
    const active = a.status === 'confirmed' || a.status === 'pending';
    return (
      <article key={a.id} className="record">
        <div>
          <b>{clients ? labels[a.type] : a.clientName || 'مراجع'}</b>{' '}
          <StatusPill
            tone={
              a.status === 'completed'
                ? 'success'
                : a.status === 'canceled'
                  ? 'cancelled'
                  : a.status
            }
          >
            {statusText[a.status]}
          </StatusPill>
          <p>
            {a.date}، ساعت {a.time} · {fa(a.durationMinutes)} دقیقه{' '}
            {!clients && labels[a.type]} {a.officeName}
          </p>
        </div>
        <div className="actions">
          <button onClick={() => notes(a)}>یادداشت</button>
          {!clients && active && (
            <>
              {a.status === 'pending' ? (
                <button onClick={() => update(a.id, 'confirmed')}>
                  تأیید نوبت
                </button>
              ) : (
                a.type === 'online' && (
                  <button onClick={() => start(a)}>ورود به جلسه</button>
                )
              )}
              <button
                onClick={() => {
                  if (confirm('جلسه برگزار شده است؟'))
                    update(a.id, 'completed');
                }}
              >
                ثبت پایان
              </button>
              <button
                onClick={() => {
                  if (confirm('این نوبت لغو شود؟')) update(a.id, 'canceled');
                }}
              >
                لغو نوبت
              </button>
            </>
          )}
        </div>
      </article>
    );
  }
  return (
    <>
      {!clients && (
        <div className="modes">
          <button aria-pressed={!planner} onClick={() => setPlanner(false)}>
            نوبت‌های رزروشده
          </button>
          <button aria-pressed={planner} onClick={() => setPlanner(true)}>
            تنظیم ساعت کاری
          </button>
        </div>
      )}
      {planner ? (
        <AvailabilityView client={client} />
      ) : (
        <section className="sheet">
          {message && (
            <p role="alert">
              {message} <button onClick={dismiss}>بستن</button>
            </p>
          )}
          <div className="filters">
            <input
              type="search"
              aria-label="جست‌وجوی مراجع"
              placeholder="جست‌وجوی نام مراجع"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {!clients && (
              <button onClick={() => setPast(!past)}>
                {past ? 'نمایش نوبت‌های پیش رو' : 'نمایش سوابق'}
              </button>
            )}
          </div>
          {!ready ? (
            !message && <p>در حال دریافت اطلاعات…</p>
          ) : !matches.length ? (
            <p>
              {query
                ? 'مراجعی با این نام پیدا نشد.'
                : 'هنوز نوبتی رزرو نشده است.'}
            </p>
          ) : clients ? (
            Array.from(people, ([id, title]) => (
              <details key={id}>
                <summary>{title || 'مراجع'}</summary>
                {matches
                  .filter((a) => a.clientId === id)
                  .reverse()
                  .map(session)}
              </details>
            ))
          ) : (
            <>
              <h2>{past ? 'سوابق نوبت‌ها' : 'نوبت‌های پیش رو'}</h2>
              {rows.length ? (
                (past ? rows.reverse() : rows).map(session)
              ) : (
                <p>نوبتی در این فهرست نیست.</p>
              )}
            </>
          )}
        </section>
      )}
    </>
  );
}
