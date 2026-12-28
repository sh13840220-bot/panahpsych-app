const env = (k: string) => Deno.env.get(k) || '';
const clean = (v: unknown) =>
  String(v ?? '')
    .replace(/[۰-۹٠-٩]/g, (c) => String(c.charCodeAt(0) & 15))
    .replace(/[ -]/g, '');
const base = 'https://napi.jibit.ir/ide/v1/';
const headers = {
  'access-control-allow-origin': 'https://admin.panahpsych.ir',
  'access-control-allow-headers':
    'authorization,apikey,content-type,x-client-info,x-supabase-client-platform,x-supabase-client-platform-version,x-supabase-client-runtime,x-supabase-client-runtime-version',
  'cache-control': 'no-store',
};
const reply = (status: string, n = 200) => Response.json({ status }, { status: n, headers });

async function jibitFetchOnce(path: string, init: RequestInit, timeoutMs: number, rawProxyUrl?: string) {
  let client: Deno.HttpClient | undefined;
  try {
    if (rawProxyUrl) {
      const u = new URL(rawProxyUrl);
      const proxy: { url: string; basicAuth?: { username: string; password: string } } = {
        url: `${u.protocol}//${u.hostname}:${u.port || '80'}`,
      };
      if (u.username || u.password) {
        proxy.basicAuth = {
          username: decodeURIComponent(u.username),
          password: decodeURIComponent(u.password),
        };
      }
      client = Deno.createHttpClient({ proxy });
    }
    const res = await fetch(base + path, {
      ...init,
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
      ...(client ? { client } : {}),
    });
    if (!res.ok) console.warn('jibit_http', path.split('?')[0], res.status);
    return res;
  } finally {
    client?.close();
  }
}

async function jibitFetch(path: string, init: RequestInit, timeoutMs: number) {
  const relayUrl = (env('JIBIT_RELAY_URL') || env('ZIBAL_RELAY_URL')).replace(/\/+$/, '');
  const relaySecret = env('JIBIT_RELAY_SECRET') || env('ZIBAL_RELAY_SECRET');
  if (/^https?:\/\//i.test(relayUrl) && relaySecret) {
    const relayHeaders = new Headers(init.headers);
    relayHeaders.set('x-relay-secret', relaySecret);
    const res = await fetch(`${relayUrl}/jibit/${path}`, {
      ...init,
      headers: relayHeaders,
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) console.warn('jibit_relay_http', path.split('?')[0], res.status);
    return res;
  }
  const proxies = [
    ...new Set(
      [env('JIBIT_PROXY_URL'), env('JIBIT_PROXY_BACKUP_URL')]
        .map((p) => p.replace(/[\[\]\s]/g, ''))
        .filter((p) => /^https?:\/\//i.test(p)),
    ),
  ];
  if (proxies.length === 0) return await jibitFetchOnce(path, init, timeoutMs);
  let lastRes: Response | undefined;
  let lastErr: unknown;
  for (const proxyUrl of proxies) {
    try {
      const res = await jibitFetchOnce(path, init, timeoutMs, proxyUrl);
      if (res.status !== 403) return res;
      lastRes = res;
    } catch (e) {
      lastErr = e;
    }
  }
  if (lastRes) return lastRes;
  throw lastErr;
}

async function registry(number: string, applicant: string, licenseNumber = '') {
  const member = clean(number);
  const license = clean(licenseNumber);
  if (!/^\d{1,10}$/.test(member)) return reply('invalid_member', 422);

  const read = async (path: string) => {
    const res = await fetch('https://my.pcoiran.ir' + path, {
      signal: AbortSignal.timeout(10000),
      redirect: 'error',
    });
    if (!res.ok) throw Error('pcoiran_http_' + res.status);
    return (await res.text()).replace(/<!--[\s\S]*?-->/g, '');
  };

  const norm = (s: string) =>
    s
      .trim()
      .replace(/^دکتر\s+/, '')
      .replace(/ي/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/[\s\u200c]/g, '');

  const list = await read('/member/?mem_id=' + member + '&submit=1');
  if (!list.includes('name="mem_id"')) throw Error('pcoiran_format');

  const paths = new Set(
    [...list.matchAll(/href="(\/member\/(\d+)\/[a-f0-9-]+\/)"/gi)]
      .filter((m) => m[2] === member)
      .map((m) => m[1]),
  );
  if (paths.size !== 1) return reply('not_found');

  const html = await read([...paths][0]);
  const profileName = html.match(/<title>\s*([^<|]+)\s*\|\s*PCOIRAN\s*<\/title>/i)?.[1]?.trim();
  if (!profileName) throw Error('pcoiran_profile_format');

  const tables = [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)].map((t) => {
    const fields: Record<string, string> = {};
    for (const row of t[1].matchAll(/<th\b[^>]*>([^<]+)<\/th>\s*<td\b[^>]*>([\s\S]*?)<\/td>/gi)) {
      const k = row[1].trim();
      fields[k] = k in fields ? '' : row[2].replace(/<[^>]+>/g, '').trim();
    }
    return fields;
  });

  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const today = ['year', 'month', 'day'].map((k) => parts.find((p) => p.type === k)?.value).join('/');

  function evalRow(row: Record<string, string>, kind: string) {
    const num = clean(row['شماره ' + kind]);
    const rawState = (row['وضعیت ' + kind] || '').trim();
    const expiry = clean(row['تاریخ اعتبار']);
    const validDate = /^1[34]\d{2}\/(0[1-9]|1[012])\/(0[1-9]|[12]\d|3[01])$/.test(expiry);
    let state: string;
    if (rawState !== 'فعال') {
      state = rawState.includes('منقضی')
        ? 'منقضی شده'
        : /باطل|ابطال|لغو/.test(rawState)
          ? 'باطل شده'
          : rawState || 'وضعیت فعال تأیید نشد';
    } else if (!validDate) {
      state = 'تاریخ اعتبار نامشخص';
    } else if (expiry < today) {
      state = 'منقضی شده';
    } else {
      state = 'فعال و معتبر';
    }
    return {
      number: num,
      status: state,
      expiry: validDate ? expiry : '',
      ok: state === 'فعال و معتبر',
      type: (row['نوع پروانه'] || row['گروه پروانه'] || '').trim(),
    };
  }

  const membershipMatches = tables.filter((t) => clean(t['شماره عضویت']) === member);
  const membership =
    membershipMatches.length === 1
      ? evalRow(membershipMatches[0], 'عضویت')
      : { number: member, status: 'ردیف عضویت در پرونده تأیید نشد', expiry: '', ok: false, type: '' };

  const licensesList = tables
    .filter((t) => clean(t['شماره پروانه']) !== '')
    .map((t) => evalRow(t, 'پروانه'));

  let matchedLicense: ReturnType<typeof evalRow> | null = null;
  if (license) {
    const hits = licensesList.filter((l) => l.number === license);
    matchedLicense =
      hits.length === 1
        ? hits[0]
        : { number: license, status: 'شماره پروانه در پرونده متقاضی تأیید نشد', expiry: '', ok: false, type: '' };
  }

  return Response.json(
    {
      status: 'found',
      same: !!applicant && norm(profileName) === norm(applicant),
      profile_name: profileName,
      membership,
      license: matchedLicense,
      licenses_list: licensesList,
    },
    { headers },
  );
}

async function handler(req: Request) {
  if (req.method === 'OPTIONS') return new Response(null, { headers });
  const authorization = req.headers.get('authorization') || '';
  if (req.method !== 'POST' || !authorization.startsWith('Bearer ')) return reply('denied', 403);
  try {
    const { kind, id, birthDate } = await req.json();
    if (
      !['registry', 'health', 'card', 'iban', 'mobile'].includes(kind) ||
      (kind !== 'health' && !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id))
    ) {
      return reply('invalid', 400);
    }
    const auth = await fetch(
      env('SUPABASE_URL') +
        '/rest/v1/rpc/' +
        (kind === 'registry' ? 'panah_owner_registry_input' : 'panah_verification_input'),
      {
        method: 'POST',
        headers: {
          authorization,
          apikey: env('SUPABASE_ANON_KEY'),
          'content-type': 'application/json',
        },
        body: JSON.stringify(
          kind === 'registry' ? { application_id: id } : { application_id: kind === 'health' ? null : id, kind },
        ),
        redirect: 'error',
        signal: AbortSignal.timeout(6000),
      },
    );
    if (!auth.ok) return reply('denied', 403);
    const data = await auth.json();
    if (!data) return reply('missing', 404);
    if (kind === 'registry') return await registry(data.member, data.applicant, data.license || '');

    const q = new URLSearchParams();
    if (kind !== 'health') {
      const national = clean(data.code);
      if (!/^\d{10}$/.test(national)) return reply('invalid_code', 422);
      q.set('nationalCode', national);
      let v = clean(data.value).toUpperCase();
      if (kind === 'mobile') {
        v = v.replace(/^(?:\+98|0098|98)(?=9)/, '0');
        if (!/^09\d{9}$/.test(v)) return reply('invalid_mobile', 422);
        q.set('mobileNumber', v);
      } else {
        const date = clean(data.birthDate || birthDate).replaceAll('/', '');
        if (!/^13\d{2}(0[1-9]|1[012])(0[1-9]|[12]\d|3[01])$/.test(date) || (+date.slice(4, 6) > 6 && date.endsWith('31'))) {
          return reply('birth_date_required', 422);
        }
        q.set('birthDate', date);
        if (kind === 'iban' && /^\d{24}$/.test(v)) v = 'IR' + v;
        if (!(kind === 'iban' ? /^IR\d{24}$/ : /^\d{16}$/).test(v)) return reply('invalid_bank_input', 422);
        q.set(kind === 'iban' ? 'iban' : 'cardNumber', v);
      }
    }

    const apiKey = env('JIBIT_API_KEY');
    const secretKey = env('JIBIT_SECRET_KEY');
    if (!apiKey || !secretKey) return reply('keys_missing', 503);
    const token = await jibitFetch(
      'tokens/generate',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ apiKey, secretKey }),
      },
      10000,
    );
    if (!token.ok) return reply('token_http_' + token.status, 502);
    const { accessToken } = await token.json();
    if (typeof accessToken !== 'string' || !accessToken) return reply('token_invalid', 502);
    if (kind === 'health') return reply('connected');

    const res = await jibitFetch('services/matching?' + q, { headers: { Authorization: 'Bearer ' + accessToken } }, 15000);
    if (!res.ok) return reply('provider_http_' + res.status, 502);
    const { matched } = await res.json();
    return typeof matched === 'boolean' ? reply(matched ? 'matched' : 'mismatch') : reply('unknown', 502);
  } catch (e) {
    return reply(e instanceof Error && e.name === 'TimeoutError' ? 'timeout' : 'unavailable', 503);
  }
}

Deno.serve(handler);
