import React, { useEffect, useState } from 'react';
import { CalendarDays, Check, Clock3, Coffee, MapPin, Pencil, Phone, Plus, Power, Trash2, Video } from 'lucide-react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { clock, dateKey, dateLabel, fa, labels, localTime, minutes, persianTime, planVisits, weekdays, type VisitKind } from '../visitSchedule';
import './visit-planner.css';

type Office = { id: string; name: string; address: string };
type Slot = { id: string; starts_at: string; duration_minutes: number; break_minutes: number; kind: VisitKind; is_open: boolean; office_id: string | null };
const icons = { online: Video, in_person: MapPin, phone: Phone };
const futureDays = (today: string) => Array.from({length: 56}, (_, i) =>
  new Date(Date.parse(today+'T12:00:00Z') + i*86400000).toISOString().slice(0,10));
function TimeRange({start, duration}:{start:number; duration:number}) {
  return <span className="vp-range" dir="ltr">{persianTime(start)} <span>–</span> {persianTime(start + duration)}</span>;
}

export function AvailabilityView({client}: {client: SupabaseClient}) {
  const today = dateKey(new Date());
  const tomorrow = dateKey(new Date(Date.now() + 86400000));
  const [first, setFirst] = useState(tomorrow);
  const [days, setDays] = useState<number[]>([(new Date(tomorrow+'T12:00:00Z').getUTCDay()+1)%7]);
  const [weeks, setWeeks] = useState(1);
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('13:00');
  const [duration, setDuration] = useState(45);
  const [gap, setGap] = useState(15);
  const [kind, setKind] = useState<VisitKind>('online');
  const [offices, setOffices] = useState<Office[]>([]);
  const [officeId, setOfficeId] = useState('');
  const [addingOffice, setAddingOffice] = useState(false);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [slots, setSlots] = useState<Slot[]>([]);
  const [editId, setEditId] = useState<string | null>(null);
  const [previewDate, setPreviewDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [message, setMessage] = useState('');

  async function reload() {
    const [times, places] = await Promise.all([
      client.from('appointment_slots').select('id,starts_at,duration_minutes,break_minutes,kind,is_open,office_id')
        .is('client_id', null).gt('starts_at', new Date().toISOString()).order('starts_at'),
      client.from('visit_offices').select('id,name,address').order('name')
    ]);
    setLoadError(Boolean(times.error || places.error));
    if (times.data) setSlots(times.data);
    if (places.data) setOffices(places.data);
    setReady(true);
  }
  useEffect(() => { void reload(); }, [client]);

  const visitingDays = editId ? [(new Date(first+'T12:00:00Z').getUTCDay()+1)%7] : days;
  const visits = planVisits(first, editId ? 1 : weeks, visitingDays, start, editId ? clock(minutes(start)+duration) : end, duration, gap, Date.now());
  const dates = [...new Set(visits.map(v => v.day))];
  const shownDate = dates.includes(previewDate) ? previewDate : dates[0];
  const timeline = visits.filter(v => v.day === shownDate);
  const selectedOffice = offices.find(o => o.id === officeId);
  const finish = new Date(Date.parse(first+'T12:00:00Z') + ((editId ? 1 : 7*weeks)-1)*86400000).toISOString().slice(0,10);
  const issue = !visitingDays.length ? 'حداقل یک روز هفته را انتخاب کنید.' :
    minutes(start) + duration > 1440 ? 'جلسه باید تا پایان همین روز تمام شود.' :
    !visits.length ? 'در این بازه نوبت کاملی در آینده جا نمی‌شود.' :
    kind==='in_person' && !selectedOffice ? 'برای ویزیت حضوری یک مطب انتخاب کنید.' : '';
  const publishedDays = new Map<string,Slot[]>();
  slots.forEach(slot => {
    const key = dateKey(new Date(slot.starts_at));
    if (!publishedDays.has(key)) publishedDays.set(key,[]);
    publishedDays.get(key)!.push(slot);
  });

  async function saveOffice() {
    if (!name.trim() || !address.trim()) { setMessage('نام و نشانی مطب را وارد کنید.'); return; }
    setBusy(true);
    try {
      const result = await client.from('visit_offices').insert({name:name.trim(),address:address.trim()}).select('id,name,address').single();
      if (result.error) { setMessage(result.error.code==='23505' ? 'این مطب قبلاً ثبت شده است.' : 'مطب ذخیره نشد. دوباره تلاش کنید.'); return; }
      setOffices(prev => [...prev,result.data]); setOfficeId(result.data.id);
      setAddingOffice(false); setName(''); setAddress(''); setMessage('مطب ذخیره شد.');
    } finally { setBusy(false); }
  }
  async function publish() {
    if (busy || issue) return;
    if (visits.some(v => Date.parse(v.iso)<=Date.now())) { setMessage('زمان شروع گذشته است. پیش‌نمایش را بررسی کنید.'); return; }
    setBusy(true); setMessage('');
    const office = kind==='in_person' ? officeId : null;
    try {
      const result = editId ? await client.rpc('edit_visit', {slot_id:editId,new_start:visits[0].iso,new_kind:kind,new_office:office,minutes:duration,pause:gap}) :
        await client.from('appointment_slots').insert(visits.map(v => ({
          starts_at:v.iso, kind, office_id:office, duration_minutes:duration, break_minutes:gap
        })));
      if (result.error) {
        setMessage(['23P01','23505'].includes(result.error.code) ? 'یکی از زمان‌ها با ویزیت یا استراحت قبلی تداخل دارد. بازه را تغییر دهید.' : 'ذخیرهٔ برنامه ممکن نشد. دوباره تلاش کنید.');
      } else if (editId && !result.data) setMessage('این نوبت دیگر قابل ویرایش نیست.');
      else { setMessage(editId ? 'تغییرات ذخیره شد.' : fa(visits.length)+' نوبت منتشر شد.'); setEditId(null); }
      await reload();
    } finally { setBusy(false); }
  }
  async function manage(slot:Slot, operation:'toggle'|'remove') {
    if (operation==='remove' && !window.confirm('این زمان ویزیت حذف شود؟')) return;
    setBusy(true);
    try {
      const {data,error} = await client.rpc('manage_visit_time',{slot_id:slot.id,operation,new_open:!slot.is_open});
      setMessage(error ? 'تغییر ذخیره نشد.' : data ? 'برنامه به‌روز شد.' : 'این نوبت دیگر قابل تغییر نیست.');
      if (editId===slot.id) setEditId(null);
      await reload();
    } finally { setBusy(false); }
  }
  function edit(slot:Slot) {
    const instant = new Date(slot.starts_at);
    setFirst(dateKey(instant)); setStart(localTime(instant)); setDuration(slot.duration_minutes);
    setGap(slot.break_minutes || 15); setKind(slot.kind); setOfficeId(slot.office_id || '');
    setEditId(slot.id); setAddingOffice(false); setMessage('');
    document.getElementById('visit-editor')?.scrollIntoView({block:'start'});
  }

  return <section className="vp" dir="rtl" id="visit-editor">
    <header className="vp-heading"><div className="vp-symbol"><CalendarDays size={26}/></div>
      <div><h1>اعلام زمان ویزیت</h1><p>روزهای کاری و ساعت جلساتت را تنظیم کن.</p></div></header>
    <div className="vp-layout">
      <fieldset className="vp-card vp-editor" disabled={busy}>
        <h2>{editId ? 'ویرایش یک نوبت' : 'برنامهٔ هفتگی'}</h2>
        {!editId && <fieldset><legend>روزهای ویزیت</legend><div className="vp-days">
          {weekdays.map((day,i) => <button key={day} aria-pressed={days.includes(i)} onClick={() => setDays(prev => prev.includes(i) ? prev.filter(d=>d!==i) : [...prev,i])}>{day}</button>)}
        </div></fieldset>}
        <div className="vp-pair">
          <label>{editId ? 'روز ویزیت' : 'شروع برنامه'}<select value={first} onChange={e=>setFirst(e.target.value)}>
            {[...new Set([first,...futureDays(today)])].sort().map(d=><option key={d} value={d}>{dateLabel(d)}</option>)}</select></label>
          {!editId && <label>تکرار برنامه<select value={weeks} onChange={e=>setWeeks(+e.target.value)}>
            {[1,2,4,8].map(w=><option key={w} value={w}>{fa(w)} هفته · تا {dateLabel(new Date(Date.parse(first+'T12:00Z')+(w*7-1)*86400000).toISOString().slice(0,10))}</option>)}</select></label>}
        </div>
        <div className="vp-pair vp-divider"><label>از ساعت<input type="time" value={start} onChange={e=>setStart(e.target.value)} /></label>
          {!editId && <label>تا ساعت<input type="time" value={end} onChange={e=>setEnd(e.target.value)}/></label>}</div>
        <div className="vp-pair"><fieldset><legend>مدت هر ویزیت</legend><div className="vp-switch">
          {[45,60].map(n=><button key={n} aria-pressed={duration===n} onClick={()=>setDuration(n)}>{fa(n)} دقیقه</button>)}</div></fieldset>
          <fieldset><legend>استراحت بین ویزیت‌ها</legend><div className="vp-switch">{[15,20].map(n=><button key={n} aria-pressed={gap===n} onClick={()=>setGap(n)}>{fa(n)} دقیقه</button>)}</div></fieldset></div>
        <fieldset className="vp-divider"><legend>نوع جلسه</legend><div className="vp-modes">{(Object.keys(labels) as VisitKind[]).map(k=>{
          const Icon=icons[k]; return <button key={k} aria-pressed={kind===k} onClick={()=>setKind(k)}><Icon size={18}/>{labels[k]}</button>;
        })}</div></fieldset>
        {kind==='in_person' && <div className="vp-office"><label>مطب این بازه<select value={officeId} onChange={e=>setOfficeId(e.target.value)}><option value="">انتخاب مطب</option>
          {offices.map(o=><option key={o.id} value={o.id}>{o.name} · {o.address}</option>)}</select></label>
          {selectedOffice && <p>{selectedOffice.address}</p>}
          <button className="vp-text" onClick={()=>setAddingOffice(!addingOffice)}>{addingOffice ? 'بستن فرم مطب' : '＋ افزودن مطب'}</button>
          {addingOffice && <div className="vp-office-form"><label>نام مطب<input value={name} maxLength={80} onChange={e=>setName(e.target.value)}/></label><label>نشانی<input value={address} maxLength={250} onChange={e=>setAddress(e.target.value)}/></label>
            <button className="vp-secondary" onClick={saveOffice}>ذخیره و انتخاب مطب</button></div>}</div>}
      </fieldset>
      <aside className="vp-preview"><div className="vp-preview-head"><div className="vp-dot"/><h2>پیش‌نمایش ویزیت‌ها</h2></div>
        <div className="vp-total"><strong>{fa(visits.length)}</strong><span>نوبت{!editId && ' تا '+dateLabel(finish)}</span></div>
        {timeline.length>0 && <><label>نمایش روز<select value={shownDate} onChange={e=>setPreviewDate(e.target.value)}>{dates.map(d=><option key={d} value={d}>{dateLabel(d)}</option>)}</select></label>
        <ol className="vp-timeline">{timeline.map((v,i)=><li key={v.iso}><div className="vp-session"><TimeRange start={v.start} duration={duration}/><span>{labels[kind]}{kind==='in_person' && selectedOffice && ' · '+selectedOffice.name}</span></div>
          {i<timeline.length-1 && <div className="vp-rest"><Coffee size={14}/>{fa(gap)} دقیقه استراحت</div>}</li>)}</ol></>}
        <p className="vp-zone"><Clock3 size={15}/> همهٔ ساعت‌ها به وقت تهران</p>
        {issue && <p>{issue}</p>}
        <button className="vp-publish" disabled={busy || !!issue || !ready || loadError} onClick={publish}><Check size={18}/>{busy ? 'در حال ذخیره…' : editId ? 'ذخیرهٔ تغییرات' : 'انتشار '+fa(visits.length)+' نوبت'}</button>
        {editId && <button className="vp-text" onClick={()=>setEditId(null)}>انصراف از ویرایش</button>}
      </aside>
    </div>
    <p role="status" className="vp-message">{message}</p>
    <section className="vp-card vp-list"><h2>زمان‌های منتشرشده</h2>
      {loadError ? <p>دریافت برنامه ممکن نشد. <button className="vp-text" onClick={reload}>تلاش دوباره</button></p> : !ready ? <p>در حال دریافت برنامه…</p> :
      !slots.length ? <p>هنوز نوبت آزادی برای نمایش نیست.</p> :
      [...publishedDays.entries()].map(([key,rows])=><details key={key}><summary>{dateLabel(key)} <span>{fa(rows.length)} زمان</span></summary>
        {rows.map(slot=><div className="vp-row" key={slot.id}><div><TimeRange start={minutes(localTime(new Date(slot.starts_at)))} duration={slot.duration_minutes}/>
          <p>{labels[slot.kind]} {offices.find(o=>o.id===slot.office_id)?.name} · {slot.is_open ? 'فعال' : 'غیرفعال'}</p></div>
          <div className="vp-actions">{[
            {label:'ویرایش',Icon:Pencil,run:()=>edit(slot)}, {label:slot.is_open ? 'غیرفعال کردن' : 'فعال کردن',Icon:Power,run:()=>manage(slot,'toggle')},
            {label:'حذف',Icon:Trash2,run:()=>manage(slot,'remove')}
          ].map(({label,Icon,run})=><button key={label} disabled={busy} aria-label={label} title={label} onClick={run}><Icon size={16}/></button>)}</div></div>)}</details>)}
    </section>
  </section>;
}
