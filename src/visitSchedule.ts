export const weekdays = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
export const labels = { online: 'آنلاین', in_person: 'حضوری', phone: 'تلفنی' };
export type VisitKind = keyof typeof labels;
export const fa = (n: number) => n.toLocaleString('fa-IR');
export function dateKey(date: Date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}
export function localTime(date: Date) {
  return date.toLocaleTimeString('en-GB', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
}
export function minutes(time: string) {
  const [h,m] = time.split(':').map(Number);
  return h * 60 + m;
}
export function clock(n: number) {
  return [Math.floor(n/60), n%60].map(x => String(x).padStart(2,'0')).join(':');
}
export const persianTime = (n: number) => clock(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[+d]);
export function dateLabel(key: string) {
  return new Date(key+'T12:00:00Z').toLocaleDateString('fa-IR', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'Asia/Tehran' });
}
export function planVisits(firstDate: string, weeks: number, days: number[], start: string, end: string, duration: number, gap: number, now: number) {
  const visits: {day: string; start: number; iso: string}[] = [];
  if (!firstDate || !(duration > 0) || gap < 0) return visits;
  const first = Date.parse(firstDate + 'T00:00:00Z');
  for (let offset=0; offset<weeks*7; offset++) {
    const date = new Date(first + offset*86400000);
    if (!days.includes((date.getUTCDay()+1)%7)) continue;
    const day = date.toISOString().slice(0,10);
    for (let t=minutes(start); t+duration<=minutes(end); t+=duration+gap) {
      const session = new Date(day+'T'+clock(t)+':00+03:30');
      if (session.getTime()>now) visits.push({day,start:t,iso:session.toISOString()});
    }
  }
  return visits;
}
