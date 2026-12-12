import type { SupabaseClient } from '@supabase/supabase-js';
import React, { useState } from 'react';
const rateFields = Object.entries({
  online: 'آنلاین',
  phone: 'تلفنی',
  in_person: 'حضوری',
}).flatMap(([kind, label]) =>
  [45, 60].map((duration_minutes) => ({
    kind,
    label,
    duration_minutes,
    key: kind + '_' + duration_minutes,
  })),
);
type Rates = Record<string, string>;

export function Rates({ client }: { client: SupabaseClient }) {
  const [savedRates, setSavedRates] = useState<Rates | null>(null);
  const [rates, setRates] = useState<Rates>({});
  const [saving, setSaving] = useState(false);
  const [rateError, setRateError] = useState('');
  const [retry, setRetry] = useState(0);
  React.useEffect(() => {
    let active = true;
    setRateError('');
    client.rpc('my_visit_rates').then(({ data, error }) => {
      if (!active) return;
      if (error || !data) setRateError('دریافت تعرفه‌ها انجام نشد.');
      else {
        setSavedRates(data);
        setRates(data);
      }
    });
    return () => {
      active = false;
    };
  }, [client, retry]);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = async () => {
    if (saving) return;
    const changes = rateFields
      .filter(
        ({ key }) =>
          savedRates && (rates[key] || '') !== (savedRates[key] || ''),
      )
      .map(({ kind, duration_minutes, key }) => ({
        kind,
        duration_minutes,
        remove: !rates[key],
        fee_toman: rates[key] ? Number(rates[key]) : null,
      }));
    if (changes.length) {
      if (
        changes.some(
          ({ fee_toman: f }) =>
            f !== null && (!Number.isInteger(f) || f < 1 || f > 2147483647),
        )
      ) {
        setRateError(
          'مبلغ باید عدد صحیح و مثبت تا سقف ۲٬۱۴۷٬۴۸۳٬۶۴۷ تومان باشد.',
        );
        return;
      }
      if (
        changes.some((c) => c.remove) &&
        !window.confirm(
          'تعرفه‌های پاک‌شده حذف می‌شوند و رزرو آن جلسات متوقف می‌شود. ادامه می‌دهید؟',
        )
      )
        return;
      setSaving(true);
      setRateError('');
      try {
        const { data, error } = await client.rpc('my_visit_rates', { changes });
        if (error || !data) throw error;
        setRates(data);
        setSavedRates(data);
      } catch {
        setRateError('تعرفه ذخیره نشد. دوباره تلاش کنید.');
        return;
      } finally {
        setSaving(false);
      }
    }
    if (savedRates) setRateError('');

    setSavedSuccess(true);
  };
  return (
    <section className="sheet">
      <h2>تعرفهٔ جلسات به تومان</h2>
      {!savedRates && !rateError && <p>در حال دریافت تعرفه‌ها…</p>}
      {savedRates && (
        <div className="fields">
          {rateFields.map(({ label, key, duration_minutes }) => (
            <label key={key}>
              {label} · {duration_minutes.toLocaleString('fa-IR')} دقیقه
              <input
                inputMode="numeric"
                disabled={saving}
                placeholder="تعیین نشده"
                value={
                  rates[key] ? Number(rates[key]).toLocaleString('fa-IR') : ''
                }
                onChange={(e) => {
                  const value = e.target.value
                    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16))
                    .replace(/[,٬ ]/g, '');
                  if (/^[0-9]{0,10}$/.test(value)) {
                    setSavedSuccess(false);
                    setRates((prev) => ({ ...prev, [key]: value }));
                  }
                }}
              />
            </label>
          ))}
        </div>
      )}
      {rateError && <p role="alert">{rateError}</p>}
      {savedRates ? (
        <button className="primary" disabled={saving} onClick={handleSave}>
          {saving ? 'در حال ذخیره…' : 'ذخیره تعرفه‌ها'}
        </button>
      ) : (
        rateError && (
          <button onClick={() => setRetry(retry + 1)}>تلاش دوباره</button>
        )
      )}
      {savedSuccess && <p role="status">تعرفه‌ها ذخیره شدند.</p>}
    </section>
  );
}
