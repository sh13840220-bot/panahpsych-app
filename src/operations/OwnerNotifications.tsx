import { useEffect, useState } from 'react';
import { BellRing, ArrowLeft, Smartphone } from 'lucide-react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isPushSupported, urlBase64ToUint8Array } from '../lib/webPush';

const titles = {
  applications: 'درخواست همکاری جدید',
  contracts: 'قرارداد جدید',
  tickets: 'پیام جدید در تیکت‌ها',
  articles: 'مقاله برای بررسی',
};
type Status = {
  count: number;
  enabled: boolean;
  pending: number;
  accepted: string | null;
  events: { topic: keyof typeof titles; created_at: string }[];
};
const key = (import.meta as unknown as { env: Record<string, string> }).env.VITE_VAPID_PUBLIC_KEY?.trim();
const time = (stamp: string) => new Date(stamp).toLocaleString('fa-IR', {
  timeZone: 'Asia/Tehran', dateStyle: 'short', timeStyle: 'short',
});

async function subscription(enable: boolean) {
  if (!isPushSupported()) return null;
  if (enable && await Notification.requestPermission() !== 'granted') throw Error('denied');
  const reg = enable
    ? await navigator.serviceWorker.register('/sw.js')
    : await navigator.serviceWorker.getRegistration('/');
  if (!reg) return null;
  if (enable) await navigator.serviceWorker.ready;
  const current = await reg.pushManager.getSubscription();
  if (!enable || current) return current;
  return reg.pushManager.subscribe({
    userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key),
  });
}

export function OwnerNotifications({ client, rev, go }: {
  client: SupabaseClient; rev: number; go: (area: string) => void;
}) {
  const [info, setInfo] = useState<Status>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [version, refresh] = useState(0);
  const supported = isPushSupported();
  const blocked = supported && Notification.permission === 'denied';

  useEffect(() => {
    let live = true;
    async function read() {
      setError('');
      try {
        const sub = await subscription(false).catch(() => null);
        const { data, error } = await client.rpc('panah_owner_device', {
          p_action: 'status', p_endpoint: sub?.endpoint || '',
        });
        if (error || !data) throw Error();
        if (live) setInfo(data);
      } catch {
        if (live) setError('وضعیت دستگاه‌ها دریافت نشد. دوباره تازه‌سازی کنید.');
      }
    }
    void read();
    return () => { live = false; };
  }, [client, rev, version]);

  async function change(action: 'enable' | 'disable' | 'test' | 'revoke_all') {
    if (busy || (action === 'revoke_all' && !confirm('ارسال اعلان مدیریت برای همهٔ دستگاه‌ها متوقف شود؟'))) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const sub = action === 'revoke_all' ? null : await subscription(action === 'enable');
      const json = sub?.toJSON();
      if (action !== 'revoke_all' && !json?.endpoint) throw Error();
      const { data, error } = await client.rpc('panah_owner_device', {
        p_action: action, p_endpoint: json?.endpoint || '', p_p256dh: json?.keys?.p256dh || '',
        p_auth: json?.keys?.auth || '',
      });
      if (error || !data) throw Error();
      setInfo(data);
      if (action === 'disable') await sub?.unsubscribe().catch(() => false);
      setMessage(action === 'test' ? 'در صف ارسال است. برای دیدن وضعیت، یک دقیقه بعد تازه‌سازی کنید.'
        : action === 'enable' ? 'دستگاه ثبت شد. برای بررسی تحویل، اعلان آزمایشی بفرستید.'
        : 'ارسال متوقف شد.');
      refresh(n => n + 1);
    } catch (e) {
      setError(e instanceof Error && e.message === 'denied'
        ? 'اجازهٔ اعلان داده نشد.' : 'درخواست انجام نشد. اتصال و تنظیمات اعلان را بررسی کنید.');
    } finally { setBusy(false); }
  }

  return <section className="owner-push">
    <strong><Smartphone size={20}/> اعلان‌های مدیر روی این گوشی</strong>
    <p>درخواست همکاری، قرارداد، پیام تیکت و مقالهٔ تازه را حتی وقتی پنل بسته است دریافت کنید.
      فقط نوع رویداد نمایش داده می‌شود. برای دیدن جزئیات باید وارد پنل شوید.</p>
    <p>خروج از حساب اعلان‌ها را قطع نمی‌کند. این گزینه را فقط روی دستگاه شخصی فعال کنید.</p>
    <p>در آیفون ابتدا در Safari از منوی اشتراک‌گذاری، «افزودن به صفحهٔ اصلی» را بزنید و پنل را از همان آیکن باز کنید.</p>
    {!supported ? <p role="status">این مرورگر در حالت فعلی از اعلان پشتیبانی نمی‌کند.</p>
      : blocked ? <p role="status">اجازهٔ اعلان این سایت را در تنظیمات مرورگر باز کنید.</p>
      : !key ? <p role="status">کلید عمومی اعلان در این نسخه تنظیم نشده است.</p> : null}
    {info && <>
      <p>دستگاه‌های ثبت‌شده · {info.count.toLocaleString('fa-IR')}
        {info.enabled && '  /  در صف این دستگاه · ' + info.pending.toLocaleString('fa-IR')}</p>
      {info.accepted && <p>آخرین پذیرش سرویس ارسال · {time(info.accepted)}</p>}
      <div className="ops-tools">
        {info.enabled ? <>
          <button disabled={busy || blocked} onClick={() => change('test')}><BellRing size={17}/>اعلان آزمایشی</button>
          <button disabled={busy} onClick={() => change('disable')}>قطع اعلان این دستگاه</button>
        </> : <button className="owner-primary" disabled={busy || !supported || blocked || !key}
          onClick={() => change('enable')}><BellRing size={17}/>فعال‌سازی روی این دستگاه</button>}
        {info.count > 0 && <button disabled={busy} onClick={() => change('revoke_all')}>قطع همهٔ دستگاه‌ها</button>}
      </div>
    </>}
    {error && <p role="alert">{error}</p>}
    {message && <p role="status">{message}</p>}
    <h3>آخرین رویدادها</h3>
    {info?.events.map(({ topic, created_at }, i) => <button key={i} className="owner-event" onClick={() => go(topic)}>
      {titles[topic]}<small>{time(created_at)}</small><ArrowLeft size={16}/>
    </button>)}
    {info && !info.events.length && <p>هنوز رویدادی ثبت نشده است.</p>}
    <h3>آمار عمومی سایت</h3>
  </section>;
}
