export const directions = { in: 'دریافت', out: 'پرداخت' };
export const states = {
  posted: 'قطعی', pending: 'در انتظار', review: 'نیازمند تطبیق', credit: 'اعتبار غیرنقدی', void: 'باطل‌شده',
};
export const sources = {
  booking: 'نوبت', survey: 'پژوهش', workshop: 'کارگاه', publication: 'ثبت و تبلیغ کارگاه',
  refund: 'استرداد کارگاه', settlement: 'تسویه مدرس', manual: 'ثبت دستی',
};
export type Entry = {
  id: string;
  day: string;
  flow: keyof typeof directions;
  status: keyof typeof states;
  source: keyof typeof sources;
  rial: string;
  category: string;
  account: string;
  reference: string;
  memo: string;
  estimated: boolean;
  void_reason: string | null;
};
export const numberFa = (v: bigint | number) => v.toLocaleString('fa-IR');
export function digits(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, c => String(c.charCodeAt(0) % 16));
}

export function asRial(value: string, unit: string) {
  const clean = digits(value.trim());
  if (!/^(?:\d{1,15}|\d{1,3}(?:[,٬]\d{3}){1,4})$/.test(clean)) return '';
  const n = BigInt(clean.replace(/[,٬]/g, '')) * (unit === 'toman' ? 10n : 1n);
  return n > 0n && n < 10n ** 15n ? n.toString() : '';
}

const persian = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', {
  timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit',
});
export function jalali(day: string | Date) {
  const parts = persian.formatToParts(typeof day === 'string' ? new Date(day + 'T12:00Z') : day);
  return ['year', 'month', 'day'].map(k => parts.find(x => x.type === k)!.value).join('/');
}
function iso(d: number) {
  return new Date(d).toISOString().slice(0, 10);
}
const starts = new Map<number, number>();
function nowruz(y: number) {
  if (!starts.has(y)) {
    for (let d = 19; d <= 23; d++) {
      const ms = Date.UTC(y + 621, 2, d);
      if (jalali(iso(ms)) === y + '/01/01') starts.set(y, ms);
    }
  }
  return starts.get(y)!;
}
export function gregorian(value: string) {
  const match = digits(value.trim()).match(/^(1[34]\d{2})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (!match) return '';
  const [, y, m, d] = match.map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return '';
  const day = iso(nowruz(y) + ((m - 1) * 30 + Math.min(m - 1, 6) + d - 1) * 86400000);
  return jalali(day).split('/').map(Number).join('/') === [y, m, d].join('/') ? day : '';
}
export function yearRange(y: number) {
  return [jalali(iso(nowruz(y))), jalali(iso(nowruz(y + 1) - 86400000))];
}
export function needsReview(row: Entry) {
  return row.status === 'posted' ? row.estimated || !row.reference : ['pending', 'review'].includes(row.status);
}
export function totals(rows: Entry[]) {
  let income = 0n, expense = 0n, checks = 0;
  for (const row of rows) {
    if (row.status === 'posted') {
      if (row.flow === 'in') income += BigInt(row.rial);
      else expense += BigInt(row.rial);
    }
    if (needsReview(row)) checks++;
  }
  return { income, expense, net: income - expense, checks };
}
export function detail(row: Entry) {
  return [row.memo, row.estimated && 'تاریخ تقریبی سفارش', row.void_reason && 'علت ابطال · ' + row.void_reason]
    .filter(Boolean).join(' · ');
}
