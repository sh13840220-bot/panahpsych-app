import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const headers = {
    'Access-Control-Allow-Origin': 'https://admin.panahpsych.ir',
    'Access-Control-Allow-Headers':
      'authorization, apikey, x-client-info, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  };
  const reply = (status: number) => new Response(JSON.stringify({ ok: status === 200 }), { status, headers });
  if (req.method === 'OPTIONS') return reply(200);
  if (req.method !== 'POST') return reply(405);
  try {
    const Authorization = req.headers.get('authorization');
    if (!Authorization) return reply(401);
    const url = Deno.env.get('SUPABASE_URL')!;
    const user = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization } } });
    const { candidate, operation, revision, note = '', selected = [], recipient = '' } = await req.json();
    if (!Number.isInteger(revision) || typeof note !== 'string' || !Array.isArray(selected)) return reply(409);
    const { data, error } = await user.rpc('partner_action_v2', {
      candidate_id: candidate,
      expected_rev: revision,
      operation,
      note,
      selected,
      recipient,
    });
    if (error || !data) return new Response(JSON.stringify({ reason: error?.message }), { status: 409, headers });
    if (!data.dispatch) return reply(200);
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: key } = await admin.rpc('partner_mail_credential');
    const invite = operation === 'invite' || operation === 'resend';
    const fix = operation === 'correction';
    // Omit &email= from the URL to avoid leaking PII in logs, referrers, and link previews.
    const link = invite
      ? 'https://contract.panahpsych.ir/?invite=' + data.token
      : fix
        ? 'https://contract.panahpsych.ir/#fix=' + data.token
        : '';
    const mail = inviteMail(data.name, link, data.email);
    if (!invite) {
      const esc = (v: string) =>
        v.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('\n', '<br>');
      const subject = fix
        ? 'درخواست تکمیل اطلاعات همکاری پناه'
        : operation === 'reject'
          ? 'نتیجه بررسی درخواست همکاری پناه'
          : 'پیام مدیریت پناه درباره درخواست همکاری';
      const intro = fix
        ? 'برای ادامه بررسی درخواست همکاری، لطفاً موارد زیر را اصلاح کنید.'
        : operation === 'reject'
          ? 'از علاقه شما به همکاری با پناه سپاسگزاریم. در حال حاضر امکان پذیرش درخواست شما را نداریم.'
          : '';
      const fields = fix ? selected.join('، ') : '';
      const end = fix
        ? 'این لینک اختصاصی و یک‌بارمصرف است و ۷ روز اعتبار دارد. پس از ثبت، درخواستتان دوباره بررسی می‌شود.'
        : '';
      const greeting = mail.text.split('\n')[0];
      mail.subject = subject;
      mail.text = [greeting, 'با سلام و احترام', intro, fields, note, link, end, 'مدیریت پلتفرم روان‌شناسی پناه', 'https://panahpsych.ir']
        .filter(Boolean)
        .join('\n\n');
      const start = mail.html.indexOf('<strong>');
      const stop = mail.html.indexOf('</td></tr>', start);
      mail.html =
        mail.html.slice(0, start).replace('دعوت به همکاری با پناه', subject) +
        '<strong>' +
        esc(greeting) +
        '</strong><br>با سلام و احترام<p>' +
        esc(intro) +
        '</p><strong>' +
        esc(fields) +
        '</strong><p>' +
        esc(note) +
        '</p>' +
        (fix
          ? '<p style="text-align:center"><a style="display:inline-block;padding:12px 20px;background:#20301E;color:white;border-radius:10px" href="' +
            link +
            '">اصلاح اطلاعات</a></p><p>' +
            end +
            '</p>'
          : '') +
        '<strong>مدیریت پلتفرم روان‌شناسی پناه</strong>' +
        mail.html.slice(stop);
    }
    let pid = null;
    let delivery = 'failed';
    if (key?.startsWith('re_')) {
      try {
        const sent = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + key,
            'Content-Type': 'application/json',
            'Idempotency-Key': 'partner-' + data.id,
          },
          body: JSON.stringify(mail),
          signal: AbortSignal.timeout(15000),
        });
        if (sent.ok) {
          pid = (await sent.json()).id;
          delivery = pid ? 'sent' : 'unknown';
        }
      } catch {
        delivery = 'unknown';
      }
    }
    const result = await admin.rpc('partner_finish', {
      eid: data.id,
      provider_id: pid,
      title: mail.subject,
      content: link ? mail.text.replace(link, '[پیوند اختصاصی]') : mail.text,
      delivery,
    });
    if (result.error) return new Response(JSON.stringify({ ok: false, reason: 'mail_log_failed' }), { status: 500, headers });
    if (!pid) {
      const reason = !key?.startsWith('re_') ? 'mail_not_configured' : 'mail_failed';
      return new Response(JSON.stringify({ ok: false, reason }), { status: 502, headers });
    }
    return reply(200);
  } catch {
    return reply(500);
  }
});

function inviteMail(name = '', link = '', email = '', preview = false) {
  const clean = String(name || '').trim().replace(/\s+/g, ' ');
  const greeting = clean && /^[\p{L}\p{M} ‌-]{2,75}$/u.test(clean) ? clean + ' گرامی' : 'همکار گرامی';
  const intro =
    'از اعتمادتان به پناه و زمانی که برای معرفی سوابق حرفه‌ای خود گذاشتید، سپاسگزاریم. درخواست همکاری شما در بررسی اولیه تأیید شده است.';
  const action =
    'لطفاً متن قرارداد را مطالعه کنید و در صورت موافقت با مفاد آن، اطلاعات خود را تکمیل و قرارداد را به‌صورت الکترونیکی امضا کنید.';
  const note = 'این پیوند اختصاصی است و از زمان صدور ۷ روز اعتبار دارد. لطفاً آن را در اختیار دیگران نگذارید.';
  const after = 'پس از امضا، قرارداد برای بررسی و تأیید نهایی به مدیریت پناه ارسال می‌شود.';
  const label = 'مشاهده و امضای قرارداد همکاری';
  const disclaimer = 'نمونهٔ آزمایشی برای مدیریت پناه · دکمهٔ قرارداد غیرفعال است';
  const closing = 'به امید آغاز همکاری با شما';
  const team = 'مدیریت پلتفرم روان‌شناسی پناه';
  const btn =
    'display:inline-block;background:#20301E;color:#ffffff;padding:12px 20px;font-size:15px;line-height:26px;font-weight:bold;border-radius:10px;text-decoration:none';
  const html = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#E2E4DD"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:20px 10px"><table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" style="max-width:570px;background:#F8F5EF;border-radius:18px;font-family:Tahoma,Arial,sans-serif;color:#20301E">
${preview ? '<tr><td align="center" style="padding:14px;font-size:13px;color:#7F634A">' + disclaimer + '</td></tr>' : ''}
<tr><td align="center" style="padding:26px 12px 18px"><img src="cid:panah-brand" alt="پناه" width="36" height="91" style="display:block;margin:auto"><h1 style="font-size:21px;margin:17px 0 0;line-height:1.6">دعوت به همکاری با پناه</h1></td></tr>
<tr><td dir="rtl" align="right" style="padding:20px 6%;background:#fff;font-size:15px;line-height:2;color:#25382A"><strong>${greeting}</strong><br>با سلام و احترام<p>${intro}</p><p>${action}</p><div style="text-align:center;margin:24px 0 14px">${preview ? '<span style="' + btn + '">' + label + '</span>' : '<a style="' + btn + '" href="' + link.replaceAll('&', '&amp;') + '">' + label + '</a>'}</div><div style="font-size:13px;color:#56634F;text-align:center">${note}</div><p>${after}</p><div style="margin-top:24px">${closing}<br><strong>${team}</strong></div></td></tr>
<tr><td align="center" style="padding:18px"><a href="https://panahpsych.ir/" style="color:#43513F;text-decoration:none" dir="ltr">panahpsych.ir</a></td></tr></table></td></tr></table></body></html>`;
  return {
    from: 'Panah <partners@panahpsych.ir>',
    to: [email],
    subject: (preview ? '[نمونه] ' : '') + 'دعوت به امضای قرارداد همکاری پناه',
    html,
    text: [
      preview ? disclaimer : '',
      greeting + '\nبا سلام و احترام',
      intro,
      action,
      label,
      preview ? '(غیرفعال)' : link,
      note,
      after,
      closing + '\n' + team,
      'https://panahpsych.ir',
    ]
      .filter(Boolean)
      .join('\n\n'),
    attachments: [
      {
        filename: 'panah.png',
        content:
          'iVBORw0KGgoAAAANSUhEUgAAAFcAAADcCAMAAAAyYc1FAAAAFVBMVEX///98im99i3B8i28hMiAiMyF7iW9IwVNxAAAAAXRSTlMAQObYZgAABIVJREFUeNrt2u2aqyoMBeBEqfd/yXtq6weQkJUAPrPP2f6aafU1XaSoPCWCNmZePtvPX9ghgLmUW79dm6cdR1cd7ahaL/Xa1oG15puTBVVnzlwdOkQuk7XCBmHxsH5YGJqUrO5wZ3C41ki6Q/j5kK+3a7Wzu7/e5dpBtGF5THbXbmlXuJdrFswe9htDQr7ZGrw0XCSIxcGyx13gFM5ykYDlJJYB7oKWe8aQXlAQDJa7nm6wYNZ2e/lchsq94n27G+AukMs3F+u0omDlI2656w/CjgF1F28MiZAgOCuYETcQsNplhesNQt3jNcMtYkCDWK0Y1pjLznj9Hay6KeIuhlvFiwZhuOsklyTXNQcPdjfsSuwOArzCu92tmQPJLhAERVzPbY9yvye4vtupxn1kJIimS8+6rhtsweV5bkrBIFou6a5ZcMgFgmi43HLhR7lZrmPYkIAbrl4uUHAjh0kut13qcNMA1xWDHYRe7ySXLXeLuavlUsxts7jri9cMWHN5lFvstU5yLfaXuWa8VgMrrhlv0DVZq4Gfde14w26a4drlPuSyMEADXK6mGHHeAYYtc/f9c2OI+9k9+6aIOTjdo3vuyIh8b+uiI10iYb1Vvl54vhf3fa+F8v7vsbzM2D3v8HiXy3Jt157XvwZbbsZiAUP15i4URCCH/XVo4JwuckEW3M1ykRsI+oxwFY3lYncm2bL+YrpIEGveafZ85gni3DEzmq4J672qu0gQfEfKmVZxkSCOaZGZVuR6jAXRuoVouEgQEbfr3lqbd8AgQm5PEK0ceoKw3GgQTRd4OCTL1d4NBtysFyl4lssRF3iqX0OudR+hDlx73Mwgoi4QRCgHe/lojhuu114/4t/lmutoQbcdMIXd4Dplpzur3nD/GgPX4cbWw7tda55cIi7Z87rqLn0uB91lgktCvN+fH9O1bey9xpH4eLafi/JNojfNrYfl+/OP9XCPvcRAqOGKT+vvl082XTZj9Vbl3n+vl7sHjbrKoubPG1R/yrJkxa2a4SYRS3BRiezqKexvbpKb1yK69TjU4ySXs7bcusWq332RFh/rrtA1qHvBlSvOU5Irwq8DlhpRfIqsXa2RtAExfyTQcq8FkcLVbu2TD85d7LpNhkvF9wieppvuxwFduCGOgrEY5CCuf+qCdZf3y85xLVBdoXbap9Lbv+tSLvCfLbLVrj6I+1SanYZrdb86bqS4JLtF+xbFaqMkuqS594C52jHJ9WDuFxavB13u+16ACWFbbhL+bfd8zE2Imh8G9IN4JiNepRJEabuxHf4Trq9hBrpYUz3l2kdBLilHNR8noSFwHgXNBdX79hSCTDLyDNg8iuxd6o9E5lH2HuU+wmYfEmLFhxf3qU0ZOjemXgdi53ao/79tQjqxAXWoI+VgZ3vVMXBw5oix09xeOD3t9sHp73LTP/dBN39tlFu+OIatXx1Tb/XioBiGurPqbbhd7ANu2WZ9rr4UN87VFkn63XQ9c/W6s67y01ya5c66jXq24F+dxKPwEDf8MOqXR7mznl1Imtwm0GNduibgP4TPj4VPhplVAAAAAElFTkSuQmCC',
        content_id: 'panah-brand',
        content_type: 'image/png',
      },
    ],
  };
}
