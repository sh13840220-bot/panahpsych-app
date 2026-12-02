import React, { useCallback, useEffect, useState } from 'react';
import { Clock, Plus } from 'lucide-react';
import type { SupabaseClient } from '@supabase/supabase-js';

type Slot = { id: string; starts_at: string; kind: string; is_open: boolean };
const zone = 'Asia/Tehran';
const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' });
const hourKey = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', hourCycle: 'h23' });
const dayLabel = new Intl.DateTimeFormat('fa-IR', { timeZone: zone, weekday: 'long', month: 'long', day: 'numeric' });
const clock = (hour: number) => hour.toLocaleString('fa-IR') + ':۰۰';
const hourOptions = Array.from({ length: 24 }, (_, i) => i);
const field = 'block w-full mt-1 rounded-xl p-2.5 bg-[#F8F5EF] text-[#47443E] border border-black/15';
const action = 'px-3 py-2 rounded-xl border border-current/20 hover:bg-[#A3B69A]/20';
const primary = 'px-4 py-2 rounded-xl bg-[#A3B69A] text-[#243020] font-bold';

export function AvailabilityView({ client }: { client: SupabaseClient }) {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [ready, setReady] = useState(false);
  const [readError, setReadError] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<'new' | Slot | null>(null);
  const [date, setDate] = useState('');
  const [start, setStart] = useState(9);
  const [end, setEnd] = useState(10);
  const [kind, setKind] = useState('online');
  const reload = useCallback(async () => {
    const { data, error } = await client.from('appointment_slots')
      .select('id, starts_at, kind, is_open').is('client_id', null)
      .gt('starts_at', new Date().toISOString()).order('starts_at');
    setReadError(Boolean(error));
    if (!error) setSlots(data || []);
    setReady(true);
  }, [client]);
  useEffect(() => { void reload(); }, [reload]);

  function open(slot?: Slot) {
    const instant = slot ? new Date(slot.starts_at) : new Date();
    const hour = slot ? Number(hourKey.format(instant)) : 9;
    setDate(dayKey.format(instant));
    setStart(hour);
    setEnd(hour + 1);
    setKind(slot?.kind || 'online');
    setMessage('');
    setEditor(slot || 'new');
  }

  async function change(slot: Slot, operation: 'remove' | 'toggle' | 'edit', newStart?: string) {
    if (operation === 'remove' && !window.confirm('این ساعت از برنامهٔ ویزیت حذف شود؟')) return;
    setBusy(true);
    try {
      const { data, error } = await client.rpc('manage_visit_time', {
        slot_id: slot.id, operation, new_start: newStart || null,
        new_kind: kind, new_open: !slot.is_open
      });
      if (error) setMessage(error.code === '23505' ? 'این ساعت قبلاً ثبت شده است.' : 'تغییر ذخیره نشد. دوباره تلاش کنید.');
      else {
        setEditor(null);
        setMessage(data ? 'برنامهٔ ویزیت به‌روز شد.' : 'این ساعت دیگر قابل تغییر نیست. فهرست به‌روز شد.');
      }
      await reload();
    } finally { setBusy(false); }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const at = (hour: number) => new Date(date + 'T' + String(hour).padStart(2, '0') + ':00:00+03:30');
    if (!(at(start).getTime() > Date.now())) { setMessage('یک ساعت در آینده انتخاب کنید.'); return; }
    if (editor && editor !== 'new') { await change(editor, 'edit', at(start).toISOString()); return; }
    setBusy(true);
    try {
      const rows = Array.from({ length: end - start }, (_, i) => ({ starts_at: at(start + i).toISOString(), kind }));
      const { error } = await client.from('appointment_slots').insert(rows);
      if (error) setMessage(error.code === '23505' ? 'بخشی از این بازه قبلاً ثبت شده. بازهٔ دیگری انتخاب کنید.' : 'انتشار بازه ممکن نشد. دوباره تلاش کنید.');
      else { setEditor(null); setMessage('زمان‌های ویزیت برای مراجعان منتشر شد.'); }
      await reload();
    } finally { setBusy(false); }
  }

  return <section dir="rtl" className="glass-panel max-w-4xl mx-auto rounded-[28px] p-5 sm:p-7 space-y-4">
    <div className="flex items-center justify-between gap-3 flex-wrap border-b border-current/10 pb-4">
      <h1 className="flex items-center gap-2 text-lg font-bold"><Clock size={20} />اعلام زمان ویزیت</h1>
      <button className={primary} disabled={busy} onClick={() => open()}><Plus className="inline" size={16} /> افزودن بازه</button>
    </div>
    <p className="text-sm">هر ساعت از بازهٔ فعال، یک نوبت قابل رزرو است. ساعت‌ها به وقت تهران هستند.</p>
    {editor && <form onSubmit={save} className="rounded-2xl bg-[#A3B69A]/10 p-4 space-y-4">
      <h2 className="font-bold">{editor === 'new' ? 'بازهٔ جدید' : 'ویرایش زمان ویزیت'}</h2>
      <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2 text-sm">
        <label>روز ویزیت<input className={field} type="date" required min={dayKey.format(new Date())} value={date} onChange={e => setDate(e.target.value)} />
          {date && dayLabel.format(new Date(date + 'T12:00:00+03:30'))}</label>
        <label>نوع جلسه<select className={field} value={kind} onChange={e => setKind(e.target.value)}>
          <option value="online">آنلاین</option><option value="in_person">حضوری</option></select></label>
        <label>از ساعت<select className={field} value={start} onChange={e => { const h = Number(e.target.value); setStart(h); setEnd(Math.max(end, h + 1)); }}>
          {hourOptions.map(h => <option key={h} value={h}>{clock(h)}</option>)}</select></label>
        {editor === 'new' && <label>تا ساعت<select className={field} value={end} onChange={e => setEnd(Number(e.target.value))}>
          {hourOptions.map(h => h + 1).filter(h => h > start).map(h => <option key={h} value={h}>{clock(h)}</option>)}</select></label>}
      </fieldset>
      <div className="flex gap-2"><button disabled={busy} className={primary}>{editor === 'new' ? 'انتشار بازه' : 'ذخیره تغییرات'}</button>
        <button disabled={busy} className={action} type="button" onClick={() => setEditor(null)}>انصراف</button></div>
    </form>}
    <p role="status">{message}</p>
    {readError ? <p>دریافت زمان‌ها ممکن نشد. <button className={action} onClick={reload}>تلاش دوباره</button></p> :
      !ready ? <p>در حال دریافت زمان‌ها…</p> : !slots.length ? <p>فعلاً زمان ویزیت آزادی ندارید.</p> :
      <ul className="space-y-2">{slots.map(slot => {
        const instant = new Date(slot.starts_at);
        const hour = Number(hourKey.format(instant));
        return <li key={slot.id} className="p-4 rounded-2xl border border-current/10 flex flex-wrap items-center justify-between gap-3">
          <div><strong>{dayLabel.format(instant)}</strong> · {slot.is_open ? 'فعال' : 'غیرفعال'}
            <div className="text-sm mt-1">{clock(hour)} تا {clock(hour + 1)} · {slot.kind === 'online' ? 'آنلاین' : 'حضوری'}</div></div>
          <div className="flex flex-wrap gap-2 text-sm">
            <button disabled={busy} className={action} onClick={() => change(slot, 'toggle')}>{slot.is_open ? 'غیرفعال کردن' : 'فعال کردن'}</button>
            <button disabled={busy} className={action} onClick={() => open(slot)}>ویرایش</button>
            <button disabled={busy} className={action} onClick={() => change(slot, 'remove')}>حذف</button>
          </div></li>;
      })}</ul>}
  </section>;
}
