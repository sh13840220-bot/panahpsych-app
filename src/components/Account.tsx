import type React from "react";
import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  Camera,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { labels, type VisitKind } from '../visitSchedule';
import './account.css';

type Ticket = {
  id: string;
  name?: string;
  username?: string;
  status: 'approved' | 'pending' | 'rejected';
  previous: string | null;
  proposed: string;
  created_at: string;
  reviewed_at?: string;
  reason?: string;
};
export type Account = {
  id: string;
  admin: boolean;
  complete: boolean;
  degree: string;
  license: string;
  specialty: string;
  experience: string;
  services: VisitKind[];
  address: string;
  phone: string;
  birth: string | null;
  photo: string | null;
  iban: string | null;
  requests: Ticket[];
};
type Scope = {
  client: SupabaseClient;
  account: Account;
  onSaved: (a: Account) => void;
};
const digits = (s: string) =>
  s.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16));
const bucket = 'therapist-portraits';
const persian = new Intl.DateTimeFormat('en-US-u-ca-persian', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'UTC',
});
function solar(date: string) {
  const parts = persian.formatToParts(new Date(date));
  return ['year', 'month', 'day']
    .map((k) => parts.find((p) => p.type === k)?.value)
    .join('/');
}
function iso(value: string) {
  const m = digits(value.trim()).match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (!m) return '';
  const [y, mo, d] = m.slice(1).map(Number);
  if (y < 1278 || y > 1500 || mo < 1 || mo > 12 || d < 1 || d > 31) return '';
  const offset = (mo - 1) * 30 + Math.min(mo - 1, 6) + d - 1;
  for (const day of [19, 20, 21, 22]) {
    const t = new Date(Date.UTC(y + 621, 2, day + offset));
    const result = t.toISOString().slice(0, 10);
    if (
      t.getTime() < Date.now() &&
      solar(result) ===
        y + '/' + String(mo).padStart(2, '0') + '/' + String(d).padStart(2, '0')
    )
      return result;
  }
  return '';
}

async function crop(file: File) {
  if (
    !['image/jpeg', 'image/webp', 'image/png'].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw Error();
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.min(640, side);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F8F5EF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(
    img,
    (img.width - side) / 2,
    (img.height - side) / 2,
    side,
    side,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  img.close();
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject()), 'image/jpeg', 0.88),
  );
}

export function Profile({
  client,
  account: a,
  onSaved,
  name,
  email,
}: Scope & { name: string; email: string }) {
  const [image, setImage] = useState<Blob | null>(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!image) return;
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);
  const url =
    preview ||
    (a.photo
      ? client.storage.from(bucket).getPublicUrl(a.photo).data.publicUrl
      : '');
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const val = (k: string) => String(data.get(k) || '').trim();
    const birth = iso(val('birth'));
    const phone = digits(val('phone'))
      .replace(/[\s-]/g, '')
      .replace(/^\+98/, '0');
    const services = data.getAll('services');
    setSaved(false);
    if (!image && !a.photo) return setError('عکس خودت را انتخاب کن.');
    if (!services.length)
      return setError('حداقل یک روش ارائهٔ خدمات انتخاب کن.');
    if (!/^09\d{9}$/.test(phone))
      return setError('شماره موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود.');
    if (!birth)
      return setError('تاریخ تولد شمسی را بررسی کن. نمونه ۱۳۷۲/۰۶/۱۷');
    setBusy(true);
    setError('');
    try {
      let photo = a.photo;
      if (image) {
        photo = a.id + '/' + crypto.randomUUID() + '.jpg';
        const upload = await client.storage
          .from(bucket)
          .upload(photo, image, { contentType: 'image/jpeg' });
        if (upload.error) {
          setError('عکس بارگذاری نشد. دوباره تلاش کن.');
          return;
        }
      }
      const { data: result, error } = await client.rpc(
        'save_therapist_profile',
        {
          fields: {
            degree: val('degree'),
            license: val('license'),
            experience: val('experience'),
            specialty: val('specialty'),
            address: val('address'),
            birth,
            phone,
            services,
            photo,
          },
        },
      );
      if (error || !result?.complete) throw Error();
      onSaved(result);
      setSaved(true);
      setImage(null);
      setPreview('');
    } catch {
      setError('پروفایل ذخیره نشد. اطلاعات را بررسی و دوباره تلاش کن.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="sheet identity"
      onSubmit={save}
      onChange={() => setSaved(false)}
    >
      <fieldset disabled={busy}>
        <div className="portrait">
          {url ? (
            <img src={url} alt="پیش‌نمایش عکس پروفایل" />
          ) : (
            <UserRound size={55} />
          )}
          <div>
            <h2>{name}</h2>
            <bdi>{email}</bdi>
            <label className="pick">
              <Camera size={17} />
              {url ? 'تغییر عکس' : 'انتخاب عکس چهره'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={async (e) => {
                  const input = e.target,
                    file = input.files?.[0];
                  if (!file) return;
                  setBusy(true);
                  setError('');
                  try {
                    setImage(await crop(file));
                  } catch {
                    setError('عکس JPG، PNG یا WebP تا ۱۰ مگابایت انتخاب کن.');
                  } finally {
                    input.value = '';
                    setBusy(false);
                  }
                }}
              />
            </label>
          </div>
        </div>
        <p>
          عکس مربعی بالا، مدرک و زمینه‌های فعالیتت در نوبت‌دهی به مراجعین نمایش
          داده می‌شن.
        </p>
        <h3>اطلاعات حرفه‌ای</h3>
        <div className="pair">
          <label>
            مدرک تحصیلی
            <input
              name="degree"
              required
              maxLength={500}
              defaultValue={a.degree}
              readOnly={!!a.degree}
            />
          </label>
          <label>
            شماره نظام روان‌شناسی
            <input
              name="license"
              required
              maxLength={500}
              defaultValue={a.license}
              readOnly={!!a.license}
            />
          </label>
          <label>
            سابقهٔ کاری
            <textarea
              name="experience"
              required
              maxLength={500}
              defaultValue={a.experience}
            />
          </label>
          <label>
            زمینه‌های فعالیت
            <textarea
              name="specialty"
              required
              maxLength={500}
              defaultValue={a.specialty}
            />
          </label>
        </div>
        <fieldset className="methods">
          <legend>نحوهٔ ارائه خدمات</legend>
          {(Object.keys(labels) as VisitKind[]).map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                name="services"
                value={k}
                defaultChecked={a.services.includes(k)}
              />
              {labels[k]}
            </label>
          ))}
        </fieldset>
        <h3>
          <LockKeyhole size={17} />
          اطلاعات خصوصی
        </h3>
        <div className="pair">
          <label>
            شماره تماس
            <input
              type="tel"
              dir="ltr"
              name="phone"
              required
              defaultValue={a.phone}
            />
          </label>
          <label>
            تاریخ تولد شمسی
            <input
              name="birth"
              dir="ltr"
              placeholder="۱۳۷۲/۰۶/۱۷"
              required
              defaultValue={a.birth ? solar(a.birth) : ''}
            />
          </label>
        </div>
        <label>
          آدرس شخصی
          <textarea
            required
            name="address"
            maxLength={500}
            defaultValue={a.address}
          />
        </label>
        <p>آدرس مطب را جداگانه در بخش نوبت‌دهی ثبت کن.</p>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      {saved && <p role="status">تغییرات ذخیره شد.</p>}
      <button type="submit" className="primary" disabled={busy}>
        {busy
          ? 'در حال پردازش…'
          : a.complete
            ? 'ذخیره تغییرات'
            : 'تکمیل پروفایل و ورود به پنل'}
      </button>
    </form>
  );
}

function numberText(value: string | null) {
  return value ? (
    <bdi className="iban" dir="ltr">
      {value.match(/.{1,4}/g)?.join(' ')}
    </bdi>
  ) : (
    'ثبت نشده'
  );
}
const status = {
  pending: 'در انتظار بررسی',
  approved: 'تأیید شد',
  rejected: 'رد شد',
};
function Summary({ item }: { item: Ticket }) {
  return (
    <>
      <div className="line">
        <strong>{status[item.status]}</strong>
        <time>{new Date(item.created_at).toLocaleDateString('fa-IR')}</time>
      </div>
      {item.name && (
        <h3>
          {item.name} <bdi>{item.username}</bdi>
        </h3>
      )}
      <p>شبای قبلی {numberText(item.previous)}</p>
      <p>شبای پیشنهادی {numberText(item.proposed)}</p>
      {item.reason && <p>پاسخ مدیر · {item.reason}</p>}
    </>
  );
}
export function Bank({ client, account: a, onSaved }: Scope) {
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const pending = a.requests.some((t) => t.status === 'pending');
  return (
    <section className="sheet bank">
      <h2>حساب تسویه</h2>
      <p>شماره شبای ثبت‌شده</p>
      {numberText(a.iban)}
      <p>شماره حساب فقط بعد از تأیید مدیر پناه تغییر می‌کنه.</p>
      {!pending && !open && (
        <button onClick={() => setOpen(true)}>
          {a.iban ? 'درخواست تغییر شبا' : 'درخواست ثبت شبا'}
        </button>
      )}
      {open && !pending && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const proposed = digits(
              String(new FormData(e.currentTarget).get('iban')),
            )
              .toUpperCase()
              .replace(/[\s-]/g, '')
              .replace(/^IR/, '');
            if (
              !/^\d{24}$/.test(proposed) ||
              Number(proposed.slice(0, 2)) < 2 ||
              Number(proposed.slice(0, 2)) > 98 ||
              BigInt(proposed.slice(2) + '1827' + proposed.slice(0, 2)) %
                BigInt(97) !==
                BigInt(1)
            )
              return setError(
                'شماره شبا معتبر نیست. ۲۴ رقم بعد از IR را بررسی کن.',
              );
            if ('IR' + proposed === a.iban)
              return setError('این شماره قبلاً ثبت شده.');
            setBusy(true);
            setError('');
            try {
              const { data, error } = await client.rpc('request_iban', {
                proposed_iban: 'IR' + proposed,
              });
              if (error || !data) throw Error();
              onSaved(data);
              setOpen(false);
            } catch {
              setError(
                'ثبت درخواست ممکن نشد. صفحه را تازه کن و وضعیت تیکت را بررسی کن.',
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            شبای جدید به نام خودت
            <input
              name="iban"
              dir="ltr"
              required
              placeholder="IR…"
              autoComplete="off"
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="actions">
            <button disabled={busy} className="primary">
              ثبت تیکت
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                setError('');
              }}
            >
              انصراف
            </button>
          </div>
        </form>
      )}
      {a.requests.map((item) => (
        <article key={item.id}>
          <Summary item={item} />
        </article>
      ))}
    </section>
  );
}

type Overview = {
  people: {
    name: string;
    status: string;
    password: boolean;
    complete: boolean;
  }[];
  requests: Ticket[];
};
function readCsv(raw: string) {
  const rows: string[][] = [];
  let row: string[] = [],
    cell = '',
    quoted = false;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (c === '"') {
      if (quoted && raw[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (c === ',' || c === '\n')) {
      row.push(cell.trim());
      cell = '';
      if (c === '\n') {
        rows.push(row);
        row = [];
      }
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell.trim()]);
  if (quoted || !rows.length) throw Error();
  const [headers, ...entries] = rows;
  const needed = [
    'نام و نام خانوادگی',
    'ایمیل',
    'شماره موبایل',
    'شماره شبا',
    'مشاوره',
    'شماره نظام روانشناسی',
    'زمینه تخصص',
    'سابقه کار',
  ];
  if (
    !needed.every((n) => headers.includes(n)) ||
    !headers.some((h) => h.startsWith('مدرک تحصیلی'))
  )
    throw Error();
  return entries
    .map((row) => {
      const get = (name: string) =>
        row[
          headers.findIndex(
            (h) => h === name || (name === 'مدرک تحصیلی' && h.startsWith(name)),
          )
        ] || '';
      return {
        name: get('نام و نام خانوادگی'),
        email: get('ایمیل'),
        phone: digits(get('شماره موبایل')),
        degree: get('مدرک تحصیلی'),
        license: get('شماره نظام روانشناسی'),
        experience: get('سابقه کار'),
        specialty: get('زمینه تخصص'),
        services: Object.keys(labels).filter((k) =>
          get('مشاوره').includes(labels[k as VisitKind]),
        ),
        address: get('آدرس'),
        birth: iso(get('تاریخ تولد')) || null,
        iban: get('شماره شبا'),
      };
    })
    .filter((r) => r.name && r.email);
}
export function Admin({ client }: { client: SupabaseClient }) {
  const [info, setInfo] = useState<Overview | null>(null);
  const [tab, setTab] = useState<'pending' | 'history' | 'people'>('pending');
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [msg, setMsg] = useState('');
  async function load() {
    setBusy(true);
    setError('');
    setMsg('');
    try {
      const { data, error } = await client.rpc('therapist_admin');
      if (error || !data) throw Error();
      setInfo(data);
    } catch {
      setError('دریافت اطلاعات مدیریت ممکن نشد.');
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, [client]);
  const items =
    info?.requests.filter(
      (t) => (t.status === 'pending') === (tab === 'pending'),
    ) || [];
  async function decide(item: Ticket, approve: boolean, note: string) {
    setError('');
    setMsg('');
    if (!approve && !note.trim())
      return setError('دلیل رد را برای درمانگر بنویس.');
    if (
      !confirm(
        (approve ? 'تغییر شبا تأیید شود؟' : 'درخواست رد شود؟') +
          '\n' +
          item.name +
          '\n' +
          item.proposed,
      )
    )
      return;
    setBusy(true);
    try {
      const { data, error } = await client.rpc('review_iban', {
        ticket: item.id,
        approve,
        note: note.trim(),
      });
      if (error || !data) throw Error();
      setInfo(data);
      setMsg(approve ? 'شبا به‌روز شد.' : 'درخواست رد شد. شماره قبلی حفظ شد.');
    } catch {
      setError('تصمیم ثبت نشد. فهرست را به‌روز کن.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="sheet bank">
      <div className="line">
        <h2>
          <ShieldCheck size={23} /> مدیریت پناه
        </h2>
        <button aria-label="به‌روزرسانی" disabled={busy} onClick={load}>
          <RefreshCw size={18} />
        </button>
      </div>
      <div className="modes">
        <button
          aria-pressed={tab === 'pending'}
          onClick={() => setTab('pending')}
        >
          تیکت‌های شبا (
          {(
            info?.requests.filter((t) => t.status === 'pending').length || 0
          ).toLocaleString('fa-IR')}
          )
        </button>
        <button
          aria-pressed={tab === 'history'}
          onClick={() => setTab('history')}
        >
          تاریخچه
        </button>
        <button
          aria-pressed={tab === 'people'}
          onClick={() => setTab('people')}
        >
          درمانگران
        </button>
      </div>
      {busy && <p role="status">در حال پردازش…</p>}
      {error && <p role="alert">{error}</p>}
      {msg && <p role="status">{msg}</p>}
      {info &&
        (tab === 'people' ? (
          <>
            {info.people.map((p, i) => (
              <div className="line" key={i}>
                <b>{p.name}</b>
                <span>
                  {p.status !== 'active'
                    ? 'غیرفعال'
                    : p.password
                      ? 'در انتظار تغییر رمز'
                      : p.complete
                        ? 'پروفایل کامل'
                        : 'پروفایل ناقص'}
                </span>
              </div>
            ))}
            <details>
              <summary>ورود اطلاعات فرم جذب</summary>
              <p>
                خروجی CSV شیت همکاری پناه را انتخاب کن. فقط حساب‌های جدید با نام
                و ایمیل یکسان تکمیل می‌شن. اطلاعات قبلی و شبای ثبت‌شده تغییر
                نمی‌کنن.
              </p>
              <input
                aria-label="فایل فرم جذب"
                type="file"
                accept=".csv"
                disabled={busy}
                onChange={async (e) => {
                  const input = e.target,
                    file = input.files?.[0];
                  if (!file) return;
                  setBusy(true);
                  setMsg('');
                  setError('');
                  let count = 0;
                  try {
                    const rows = readCsv(await file.text());
                    if (
                      !confirm(
                        'تطبیق ' +
                          rows.length.toLocaleString('fa-IR') +
                          ' پاسخ با حساب‌های درمانگران؟',
                      )
                    )
                      return;
                    for (const response of rows) {
                      const { data, error } = await client.rpc(
                        'import_therapist_form',
                        { response },
                      );
                      if (error) throw Error();
                      if (data) count++;
                    }
                    setMsg(
                      count.toLocaleString('fa-IR') +
                        ' حساب جدید با فرم تطبیق داده شد.',
                    );
                  } catch {
                    setError(
                      'ورود اطلاعات متوقف شد. فایل و اتصال را بررسی کن.',
                    );
                  } finally {
                    input.value = '';
                    setBusy(false);
                  }
                }}
              />
            </details>
          </>
        ) : items.length ? (
          items.map((item) => (
            <article key={item.id}>
              <Summary item={item} />
              {item.status === 'pending' && (
                <form onSubmit={(e) => e.preventDefault()}>
                  <label>
                    پاسخ به درمانگر (برای رد الزامی است)
                    <textarea name="note" maxLength={500} />
                  </label>
                  <div className="actions">
                    {[true, false].map((ok) => (
                      <button
                        type="button"
                        className={ok ? 'primary' : ''}
                        key={String(ok)}
                        disabled={busy}
                        onClick={(e) =>
                          decide(
                            item,
                            ok,
                            String(
                              new FormData(e.currentTarget.form!).get('note') ||
                                '',
                            ),
                          )
                        }
                      >
                        {ok ? 'تأیید تغییر شبا' : 'رد درخواست'}
                      </button>
                    ))}
                  </div>
                </form>
              )}
            </article>
          ))
        ) : (
          <p>
            {tab === 'pending'
              ? 'درخواستی در انتظار بررسی نیست.'
              : 'هنوز تصمیمی ثبت نشده.'}
          </p>
        ))}
    </section>
  );
}
