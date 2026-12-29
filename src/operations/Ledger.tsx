import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDownLeft, ArrowUpRight, FileSpreadsheet, Plus, Printer, Scale, Search } from 'lucide-react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { asRial, detail, directions, gregorian, jalali, needsReview, numberFa, sources, states, totals, yearRange, type Entry } from './ledgerModel';

const pageSize = 25;
const options = (values: Record<string, string>) => Object.entries(values).map(([v, label]) =>
  <option key={v} value={v}>{label}</option>);
const showDate = (day: string) => jalali(day).replace(/\d/g, d => numberFa(+d));
const currentYear = () => +jalali(new Date()).split('/')[0];

function EntryForm({ client, done, close }: {
  client: SupabaseClient; done: (day: string) => void; close: () => void;
}) {
  const [id] = useState(() => crypto.randomUUID());
  const [amount, setAmount] = useState('');
  const [unit, setUnit] = useState('toman');
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState('');
  const rial = asRial(amount, unit);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    const get = (field: string) => String(form.get(field) || '').trim();
    const day = gregorian(get('day'));
    if (!day || day > gregorian(jalali(new Date()))) return fail('تاریخ شمسی معتبر تا امروز را وارد کنید.');
    if (!rial) return fail('مبلغ را به صورت عدد صحیح مثبت، حداکثر ۱۵ رقم ریال وارد کنید.');
    if (['category','account','memo'].some(k => get(k).length < 2)) return fail('دسته، حساب و شرح را کامل کنید.');
    setBusy(true);
    fail('');
    try {
      const result = await client.rpc('panah_cash_record', {
        p_id: id, p_day: day, p_flow: get('flow'), p_rial: rial, p_account: get('account'),
        p_category: get('category'), p_reference: get('reference'), p_memo: get('memo'),
      });
      if (result.error?.code === '23505') return fail('این شماره سند قبلاً برای همین حساب و جهت ثبت شده است.');
      if (result.error || result.data !== id) throw Error();
      done(day);
    } catch { fail('ثبت تأیید نشد. پیش از ثبت مجدد، دفتر را تازه‌سازی و بررسی کنید.'); }
    finally { setBusy(false); }
  }
  return <form className="cash-form" onSubmit={submit}>
    <strong>ثبت سند دستی</strong>
    <p>فقط موارد خارج از ثبت خودکار را وارد کنید. برای حفظ محرمانگی از کد طرف حساب استفاده کنید و اطلاعات درمانی یا شماره کارت ننویسید.</p>
    <div className="cash-fields">
      <label>نوع سند<select name="flow" defaultValue="out">{options(directions)}</select></label>
      <label>تاریخ شمسی<input name="day" dir="ltr" defaultValue={jalali(new Date())} required maxLength={10}/></label>
      <label>مبلغ<input value={amount} onChange={e => setAmount(e.target.value)} inputMode="numeric" dir="ltr" required maxLength={19}/></label>
      <label>واحد<select value={unit} onChange={e => setUnit(e.target.value)}>
        <option value="toman">تومان</option><option value="rial">ریال</option>
      </select></label>
      <label>دسته<input name="category" required maxLength={60} list="cash-categories" placeholder="مثلاً اجاره"/>
        <datalist id="cash-categories">{['اجاره','زیرساخت','تبلیغات','تسویه درمانگر','کارمزد بانکی','حقوق','مالیات','بازپرداخت','فروش خدمات','سایر'].map(c => <option key={c}>{c}</option>)}</datalist>
      </label>
      <label>حساب یا روش<input name="account" required maxLength={60} placeholder="مثلاً حساب کاری"/></label>
      <label>شماره سند یا پیگیری<input name="reference" maxLength={90} placeholder="اختیاری"/></label>
      <label>شرح<input name="memo" required maxLength={200} placeholder="شرح و کد طرف حساب"/></label>
    </div>
    {rial && <p>مبلغ ثبت در دفتر · {numberFa(BigInt(rial))} ریال</p>}
    {error && <p role="alert">{error}</p>}
    <div className="ops-tools"><button disabled={busy} className="owner-primary">ذخیره سند</button>
      <button type="button" disabled={busy} onClick={close}>انصراف</button></div>
  </form>;
}

function PrintReport({ rows, period }: { rows: Entry[]; period: string }) {
  const t = totals(rows);
  return createPortal(<div dir="rtl" className="cash-print">
    <h1>پناه · دفتر دریافت‌ها و پرداخت‌ها</h1>
    <p>{period} · {numberFa(rows.length)} ردیف · مبالغ به ریال</p>
    <p>دریافت قطعی {numberFa(t.income)}　 پرداخت قطعی {numberFa(t.expense)}　 خالص گردش نقدی <bdi>{numberFa(t.net)}</bdi></p>
    <p>فقط ردیف‌های قطعی در جمع منظور شده‌اند. این گزارش برای تطبیق حساب‌ها تهیه شده است.</p>
    <table><thead><tr>{['تاریخ شمسی','نوع و منبع','دسته و شرح','حساب و پیگیری','وضعیت','مبلغ ردیف (ریال)'].map(s => <th key={s}>{s}</th>)}</tr></thead>
      <tbody>{rows.map(r => <tr key={r.id}>
        <td>{showDate(r.day)}</td><td>{directions[r.flow]}<br/>{sources[r.source]}</td>
        <td>{r.category}<br/>{detail(r)}</td><td>{r.account}<br/><bdi>{r.reference || 'بدون شماره'}</bdi></td>
        <td>{states[r.status]}</td><td>{numberFa(BigInt(r.rial))}</td>
      </tr>)}</tbody>
    </table>
  </div>, document.body);
}

export default function Ledger({ client, rev }: { client: SupabaseClient; rev: number }) {
  const [range, setRange] = useState(() => yearRange(currentYear()));
  const [from, to] = range;
  const start = gregorian(from), end = gregorian(to);
  const valid = start && end && start <= end && Date.parse(end) - Date.parse(start) <= 365 * 86400000;
  const [version, reload] = useState(0);
  const [result, setResult] = useState<{ key: string; entries: Entry[] }>();
  const request = [start, end, rev, version].join('/');
  const [source, setSource] = useState('');
  const [status, setStatus] = useState('');
  const [term, setTerm] = useState('');
  const [flow, setFlow] = useState('');
  const [page, setPage] = useState(0);
  const [adding, add] = useState(false);
  const [notice, tell] = useState('');
  const [error, fail] = useState('');
  const [writing, write] = useState(false);
  const [printing, print] = useState(false);
  const [cancel, setCancel] = useState('');
  const printRef = useRef(false);

  useEffect(() => {
    let live = true;
    setPage(0);
    fail('');
    setResult(undefined);
    if (!valid) return;
    async function read() {
      try {
        const { data, error } = await client.rpc('panah_cash_report', { p_start: start, p_end: end });
        if (error || !Array.isArray(data)) throw Error();
        if (live) setResult({ key: request, entries: data });
      } catch {
        if (live) fail('گزارش دریافت نشد. اتصال و دسترسی را بررسی و صفحه را تازه‌سازی کنید.');
      }
    }
    void read();
    return () => { live = false; };
  }, [client, request, valid, start, end]);

  useEffect(() => {
    if (!printing) return;
    let active = true;
    const finish = () => { print(false); printRef.current = false; };
    window.addEventListener('afterprint', finish);
    document.fonts.ready.then(() => { if (active) window.print(); });
    return () => { active = false; window.removeEventListener('afterprint', finish); };
  }, [printing]);

  const entries = result?.key === request ? result.entries : null;
  const rows = useMemo(() => (entries || []).filter(r =>
    (!source || r.source === source) && (!status || r.status === status || (status==='check' && needsReview(r))) && (!flow || r.flow === flow) &&
    [r.category,r.memo,r.reference,r.id,r.account].join(' ').toLowerCase().includes(term.trim().toLowerCase())
  ), [entries, source, status, flow, term]);
  const t = totals(rows);
  const period = [from + ' تا ' + to, sources[source as Entry['source']], status==='check' ? 'قابل بررسی' : states[status as Entry['status']],
    directions[flow as Entry['flow']], term].filter(Boolean).join(' · ');
  function reset() {
    setTerm(''); setSource(''); setFlow(''); setStatus(''); setPage(0);
  }
  async function revoke(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const reason = String(new FormData(e.currentTarget).get('reason') || '').trim();
    if (reason.length < 3 || writing) return;
    write(true);
    try {
      const result = await client.rpc('panah_cash_void', { p_id: cancel.slice(7), p_reason: reason });
      if (result.error) throw Error();
      setCancel(''); tell('سند با حفظ سابقه باطل شد.'); reload(n => n + 1);
    } catch { fail('ابطال تأیید نشد. دفتر را تازه‌سازی کنید.'); }
    finally { write(false); }
  }
  async function excel() {
    write(true);
    try { await (await import('./excel')).downloadWorkbook(rows, period); }
    catch { fail('ساخت فایل Excel ممکن نشد. بازه را بررسی کنید و دوباره تلاش کنید.'); }
    finally { write(false); }
  }
  return <section className="cash-book">
    <div className="cash-top">
      <div><strong>گردش حساب پناه</strong><p>مبالغ به ریال · زمان تهران</p></div>
      <div className="cash-buttons">
        <button className="owner-primary" onClick={() => { add(true); tell(''); }} disabled={adding}><Plus size={18}/>سند جدید</button>
        <button disabled={!rows.length || writing} onClick={excel}><FileSpreadsheet size={16}/>Excel</button>
        <button disabled={!rows.length || writing} onClick={() => {
          if (!printRef.current) { printRef.current = true; print(true); }
        }}><Printer size={16}/>چاپ / PDF</button>
      </div>
    </div>
    {adding && <EntryForm client={client} close={() => add(false)} done={day => {
      add(false); reset();
      if (!valid || day < start || day > end) setRange(yearRange(+jalali(day).split('/')[0]));
      tell('سند ثبت شد.'); reload(n => n + 1);
    }}/>}
    {notice && <p role="status">{notice}</p>}
    <div className="cash-period">
      <label>از تاریخ شمسی<input dir="ltr" value={from} maxLength={10} onChange={e => setRange([e.target.value,to])}/></label>
      <label>تا تاریخ شمسی<input dir="ltr" value={to} maxLength={10} onChange={e => setRange([from,e.target.value])}/></label>
      {[currentYear(),currentYear()-1].map(y => <button key={y} onClick={() => setRange(yearRange(y))}
        aria-pressed={yearRange(y).join()===range.join()}>سال {numberFa(y)}</button>)}
    </div>
    {!valid && <p role="alert">تاریخ‌ها را به شکل ۱۴۰۵/۰۱/۰۱ و حداکثر برای ۳۶۶ روز پیاپی وارد کنید.</p>}
    {error && <p role="alert">{error}</p>}
    {valid && !entries && !error && <p role="status">در حال دریافت سندها…</p>}
    {entries && <>
      <div className="cash-metrics">
        <div><span><ArrowDownLeft size={18}/>دریافت قطعی</span><b>{numberFa(t.income)}</b></div>
        <div><span><ArrowUpRight size={18}/>پرداخت قطعی</span><b>{numberFa(t.expense)}</b></div>
        <div><span><Scale size={18}/>خالص گردش نقدی</span><b dir="ltr">{numberFa(t.net)}</b></div>
      </div>
      <p>جمع‌ها و خروجی‌ها برای تمام ردیف‌های فیلترشده‌اند. خالص گردش نقدی با سود مشمول مالیات تفاوت دارد.</p>
      <details className="cash-guide"><summary>کدام موارد به بررسی نیاز دارند؟ ({numberFa(t.checks)})</summary>
        <p>مبالغ در انتظار، نیازمند تطبیق، اعتبار کیف پول و سندهای باطل در جمع قطعی نیستند. سند بدون شماره یا با تاریخ تقریبی را با رسید بانکی تطبیق دهید.</p>
        <p>نوبت، پژوهش، شهریه و انتشار کارگاه، استرداد و تسویهٔ مدرس از سامانه خوانده می‌شوند. تسویهٔ درمانگر، کارمزد و سایر مبالغ خارج سامانه را دستی ثبت کنید.</p>
      </details>
      <div className="cash-filter" onChange={() => setPage(0)}>
        <label><Search size={16}/><input aria-label="جست‌وجوی سند" placeholder="دسته، حساب یا کد سند" type="search" maxLength={70} value={term} onChange={e => setTerm(e.target.value)}/></label>
        <select aria-label="منبع" value={source} onChange={e => setSource(e.target.value)}><option value="">همه منابع</option>{options(sources)}</select>
        <select aria-label="نوع گردش" value={flow} onChange={e => setFlow(e.target.value)}><option value="">هر دو جهت</option>{options(directions)}</select>
        <select aria-label="وضعیت سند" value={status} onChange={e => setStatus(e.target.value)}><option value="">همه وضعیت‌ها</option><option value="check">قابل بررسی</option>{options(states)}</select>
      </div>
      <div className="cash-top"><strong>ریز گردش‌ها · {numberFa(rows.length)} ردیف</strong>
        {(term || status || source || flow) && <button onClick={reset}>پاک کردن فیلترها</button>}</div>
      {!rows.length && <p>در این محدوده سندی پیدا نشد.</p>}
      {rows.slice(page * pageSize, (page + 1) * pageSize).map(r => <div className="cash-row" key={r.id}>
        <div><strong>{r.category}</strong>{r.category!==sources[r.source] && ' · '+sources[r.source]}<p>{showDate(r.day)} · {r.account}</p></div>
        <div><bdi>{r.flow === 'out' ? '−' : '+'}{numberFa(BigInt(r.rial))}</bdi><p>{directions[r.flow]} · {states[r.status]}</p></div>
        <details><summary>{r.reference ? <>پیگیری <bdi>{r.reference}</bdi></> : 'بدون شماره سند'}{r.estimated ? ' · تاریخ تقریبی' : ''}</summary>
          <p>{detail(r)}</p><small dir="ltr">{r.id}</small>
          {r.source === 'manual' && r.status === 'posted' && (cancel === r.id ?
            <form className="ops-tools" onSubmit={revoke}><input placeholder="علت ابطال" aria-label="علت ابطال" name="reason" minLength={3} maxLength={160} required/>
              <button disabled={writing}>تأیید ابطال</button><button type="button" onClick={() => setCancel('')}>انصراف</button></form>
            : <button onClick={() => setCancel(r.id)}>ابطال سند</button>)}
        </details>
      </div>)}
      {rows.length > pageSize && <div className="ops-tools">
        <button disabled={!page} onClick={() => setPage(page-1)}>قبلی</button>
        {numberFa(page+1)} از {numberFa(Math.ceil(rows.length/pageSize))}
        <button disabled={(page+1)*pageSize>=rows.length} onClick={() => setPage(page+1)}>بعدی</button>
      </div>}
      {printing && <PrintReport rows={rows} period={period}/>}
    </>}
  </section>;
}
