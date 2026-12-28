import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': 'https://admin.panahpsych.ir',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

const jsonReply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

function randomInt(maxExclusive: number): number {
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);
  while (true) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % maxExclusive;
  }
}

function generateStrongPassword(length = 14): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$%&*!?';
  const all = upper + lower + digits + symbols;
  const chars = [
    upper[randomInt(upper.length)],
    lower[randomInt(lower.length)],
    digits[randomInt(digits.length)],
    symbols[randomInt(symbols.length)],
  ];
  while (chars.length < length) {
    chars.push(all[randomInt(all.length)]);
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function normalizePhone(raw: string): string {
  const digits = String(raw || '')
    .replace(/[۰-۹٠-٩]/g, (c) => String(c.charCodeAt(0) & 15))
    .replace(/[^\d+]/g, '');
  if (/^00/.test(digits)) return '+' + digits.slice(2);
  if (/^\+980?9\d{9}$/.test(digits)) return '0' + digits.slice(-10);
  if (/^980?9\d{9}$/.test(digits)) return '0' + digits.slice(-10);
  return digits;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonReply({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const authHeader = req.headers.get('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      return jsonReply({ error: 'احراز هویت لازم است.' }, 401);
    }

    const token = authHeader.slice(7);
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const {
      data: { user },
      error: userError,
    } = await adminClient.auth.getUser(token);
    if (userError || !user) {
      return jsonReply({ error: 'کاربر معتبر نیست.' }, 401);
    }

    // Strict sole-owner check matching all PANAH operational RPCs
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: isOwner, error: ownerError } = await userClient.rpc('panah_owner');
    if (ownerError || isOwner !== true) {
      return jsonReply({ error: 'شما اجازه ساخت حساب درمانگر را ندارید.' }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const contractId = typeof body.contract_id === 'string' && /^[a-f0-9-]{36}$/i.test(body.contract_id.trim())
      ? body.contract_id.trim()
      : null;

    let fullName = String(body.full_name || '').trim();
    let email = String(body.email || '').trim().toLowerCase();
    let phone = String(body.phone || '').trim();
    let specialty = String(body.specialty || '').trim();

    const { data: lookup, error: lookupError } = await adminClient.rpc('panah_psychologist_onboarding_lookup', {
      p_contract_id: contractId,
      p_email: contractId ? null : email || null,
    });
    if (lookupError || !lookup) {
      return jsonReply({ error: 'بررسی اطلاعات پرونده ممکن نشد.' }, 500);
    }

    if (contractId) {
      if (!lookup.contract_found || !lookup.contract) {
        return jsonReply({ error: 'قرارداد مورد نظر پیدا نشد.' }, 404);
      }
      if (!lookup.contract.is_approved) {
        return jsonReply({ error: 'ابتدا قرارداد باید تأیید نهایی شود.' }, 400);
      }
      fullName = fullName || String(lookup.contract.full_name || '').trim();
      email = String(lookup.contract.email || '').trim().toLowerCase();
      phone = phone || String(lookup.contract.phone || '').trim();
      specialty = specialty || String(lookup.specialty || '').trim();
    }

    const normalizedPhone = normalizePhone(phone);
    if (!fullName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !normalizedPhone) {
      return jsonReply({ error: 'نام کامل، ایمیل معتبر و شماره تماس الزامی است.' }, 400);
    }

    const existingUser = lookup.existing_user as
      | { id: string; email: string; is_psychologist: boolean; is_admin: boolean }
      | null
      | undefined;

    if (existingUser?.is_psychologist) {
      return jsonReply({ error: 'حساب درمانگر برای این ایمیل قبلاً ساخته شده است.' }, 409);
    }
    if (existingUser?.is_admin) {
      return jsonReply({ error: 'این ایمیل متعلق به حساب مدیریت است.' }, 409);
    }

    const { data: existingPhone } = await adminClient
      .from('psychologists')
      .select('id')
      .eq('phone', normalizedPhone)
      .maybeSingle();
    if (existingPhone) {
      return jsonReply({ error: 'این شماره تماس قبلاً برای درمانگر دیگری ثبت شده است.' }, 409);
    }

    // Generate cryptographically random unique username
    let username = '';
    for (let attempt = 0; attempt < 25; attempt++) {
      const candidate = `panah${10000 + randomInt(90000)}`;
      const { data: dup } = await adminClient.from('psychologists').select('id').eq('username', candidate).maybeSingle();
      if (!dup) {
        username = candidate;
        break;
      }
    }
    if (!username) {
      return jsonReply({ error: 'تولید نام کاربری یکتا ممکن نشد. دوباره تلاش کنید.' }, 500);
    }

    const initialPassword = generateStrongPassword(14);
    let targetUserId = '';
    let upgradedExisting = false;

    if (existingUser?.id) {
      // Applicant already registered on panahpsych.ir with this verified email: upgrade account safely
      const { data: curAuth } = await adminClient.auth.admin.getUserById(existingUser.id);
      const prevMeta = (curAuth?.user?.user_metadata as Record<string, unknown> | undefined) || {};
      const { error: updErr } = await adminClient.auth.admin.updateUserById(existingUser.id, {
        password: initialPassword,
        email_confirm: true,
        user_metadata: {
          ...prevMeta,
          role: 'psychologist',
          username,
          full_name: fullName,
        },
      });
      if (updErr) {
        return jsonReply({ error: 'به‌روزرسانی حساب کاربری موجود ناموفق بود.' }, 500);
      }
      targetUserId = existingUser.id;
      upgradedExisting = true;
    } else {
      const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
        email,
        password: initialPassword,
        email_confirm: true,
        user_metadata: {
          role: 'psychologist',
          username,
          full_name: fullName,
        },
      });
      if (authError || !authData.user) {
        return jsonReply({ error: authError?.message || 'ساخت حساب کاربری ناموفق بود.' }, 400);
      }
      targetUserId = authData.user.id;
    }

    const { error: profileError } = await adminClient.from('psychologists').insert({
      id: targetUserId,
      username,
      phone: normalizedPhone,
      full_name: fullName,
      specialty: specialty || null,
      status: 'active',
      must_change_password: true,
    });

    if (profileError) {
      if (!upgradedExisting) {
        await adminClient.auth.admin.deleteUser(targetUserId);
      }
      return jsonReply({ error: 'ثبت پروفایل درمانگر ناموفق بود.' }, 500);
    }

    await adminClient.rpc('panah_log_psychologist_created', {
      p_actor_id: user.id,
      p_psychologist_id: targetUserId,
      p_note: contractId
        ? `ساخت حساب از قرارداد تأییدشده (${username})${upgradedExisting ? ' · ارتقای حساب موجود' : ''}`
        : `ساخت دستی حساب درمانگر (${username})${upgradedExisting ? ' · ارتقای حساب موجود' : ''}`,
    });

    return jsonReply({
      success: true,
      upgraded_existing_account: upgradedExisting,
      psychologist: {
        id: targetUserId,
        username,
        email,
        phone: normalizedPhone,
        full_name: fullName,
        specialty: specialty || null,
        initial_password: initialPassword,
      },
    });
  } catch (error) {
    console.error('create-psychologist', error);
    return jsonReply({ error: 'خطای غیرمنتظره‌ای رخ داد.' }, 500);
  }
});
