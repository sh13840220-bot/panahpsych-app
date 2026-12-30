import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const owner = crypto.randomUUID();
const clientA = crypto.randomUUID();
const clientB = crypto.randomUUID();
const therapist = crypto.randomUUID();

const db = new PGlite();
const sql = (name) => readFileSync(`supabase/migrations/${name}.sql`, 'utf8');

// Minimal real PNG (1x1 transparent pixel)
const VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

// Minimal real JPEG (1x1 pixel header + padding to satisfy >=64 chars)
const validJpegBytes = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
  0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
  ...Array(40).fill(0),
]);
const VALID_JPEG_DATA_URL = `data:image/jpeg;base64,${validJpegBytes.toString('base64')}`;

// Minimal WebP RIFF+WEBP header
const validWebpBytes = Buffer.alloc(64, 0);
validWebpBytes.write('RIFF', 0, 'ascii');
validWebpBytes.writeUInt32LE(56, 4);
validWebpBytes.write('WEBP', 8, 'ascii');
validWebpBytes.write('VP8 ', 12, 'ascii');
const VALID_WEBP_DATA_URL = `data:image/webp;base64,${validWebpBytes.toString('base64')}`;

// Fake WebP (RIFF + AVI instead of WEBP) — must be rejected
const fakeWebpBytes = Buffer.alloc(64, 0);
fakeWebpBytes.write('RIFF', 0, 'ascii');
fakeWebpBytes.writeUInt32LE(56, 4);
fakeWebpBytes.write('AVI ', 8, 'ascii');
const FAKE_WEBP_DATA_URL = `data:image/webp;base64,${fakeWebpBytes.toString('base64')}`;

await db.exec(`
  create role anon;
  create role authenticated;
  create role service_role;
  create schema auth;
  create schema therapist_private;
  create schema contract_private;

  create table auth.users(id uuid primary key, email varchar(255), email_confirmed_at timestamptz);
  insert into auth.users values
    ('${owner}', 'owner@example.test', now()),
    ('${clientA}', 'client-a@example.test', now()),
    ('${clientB}', 'client-b@example.test', now()),
    ('${therapist}', 'therapist@example.test', now());

  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('app.member', true), '')::uuid
  $$;

  create table public.profiles(id uuid primary key, full_name text, email text, created_at timestamptz default now());
  insert into public.profiles values
    ('${clientA}', 'کاربر آزمایشی الف', 'client-a@example.test', now()),
    ('${clientB}', 'کاربر آزمایشی ب', 'client-b@example.test', now());

  create table public.psychologists(id uuid primary key, full_name text, specialty text, status text, must_change_password boolean, created_at timestamptz default now());
  insert into public.psychologists values
    ('${owner}', 'مدیر سیستم', 'عمومی', 'active', false, now()),
    ('${therapist}', 'درمانگر آزمایشی', 'CBT', 'active', false, now());

  create table public.admin_users(user_id uuid primary key);
  insert into public.admin_users values ('${owner}');

  create table therapist_private.owner_identity(user_id uuid primary key);
  insert into therapist_private.owner_identity values ('${owner}');

  create table therapist_private.ops_log(id uuid default gen_random_uuid(), actor_id uuid, event text, target text, note text, created_at timestamptz default now());
  create table therapist_private.details(owner_id uuid, completed_at timestamptz);
  create table therapist_private.booking_pauses(user_id uuid);
  create table therapist_private.site_controls(key text primary key, value text, changed_at timestamptz default now());
  create table therapist_private.bug_reports(id uuid primary key default gen_random_uuid(), source text, category text, description text, contact text, page_url text, user_agent text, reporter_id uuid, status text default 'open', created_at timestamptz default now(), updated_at timestamptz default now());

  create table public.booking_payments(id uuid primary key default gen_random_uuid(), client_id uuid, slot_id uuid, client_name text, therapist text, status text, fee_toman int, tracking_code text, starts_at timestamptz, expires_at timestamptz, created_at timestamptz default now());
  create table public.zibal_attempts(payment_id uuid, track text, amount bigint, outcome text, created_at timestamptz default now());
  create table public.digipay_attempts(provider_id uuid, payment_id uuid, tracking text, amount bigint, verified_at timestamptz);
  create table public.appointment_slots(id uuid primary key default gen_random_uuid(), psychologist_id uuid, office_id uuid, starts_at timestamptz, kind text, duration_minutes int, client_id uuid, client_name text, is_open boolean default true);
  create table public.visit_offices(id uuid primary key default gen_random_uuid(), psychologist_id uuid, name text, city text, address text);
  create table public.visit_rates(psychologist_id uuid, kind text, duration_minutes int, fee_toman bigint);
  create table public.contracts(id uuid primary key default gen_random_uuid(), full_name text, national_id text, phone text, email text, is_approved boolean default false, created_at timestamptz default now());
  create table public.assessment_results(id uuid default gen_random_uuid(), user_id uuid, test_type text, completed_at timestamptz default now());
  create table contract_private.intake_acceptances(contract_id text, verification_reference text);
  create table contract_private.legal_archives(contract_id uuid, verification_method text, verification_reference text);

  create table therapist_private.owner_events(id uuid primary key default gen_random_uuid(), topic text, created_at timestamptz default now());
  create function therapist_private.notify_owner() returns trigger language plpgsql security definer set search_path = '' as $$
  begin
    insert into therapist_private.owner_events(topic) values (tg_argv[0]);
    return new;
  end $$;
`);

await db.exec(`
  create function therapist_private.actor(manager boolean default false)
  returns uuid language plpgsql stable set search_path = '' as $$
  declare who uuid := auth.uid();
  begin
    if not exists(select from public.psychologists where id=who and status='active' and not must_change_password)
    or (manager and not exists(select from public.admin_users a join therapist_private.owner_identity o using(user_id)
      join auth.users u on u.id=a.user_id where a.user_id=who and u.email_confirmed_at is not null))
    then raise insufficient_privilege; end if;
    return who;
  end $$;
`);

// Apply v1 support_tickets migration then v2 migration
await db.exec(sql('20261219130000_support_tickets'));
await db.exec(`
  create trigger notify_owner_message after insert on therapist_private.support_ticket_messages
  for each row when (new.sender_role = 'user') execute function therapist_private.notify_owner('tickets');
`);
await db.exec(sql('20261230190000_support_tickets_v2'));

async function rpc(who, fn, args = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('app.member', $1, true)", [who || '']);
    await tx.exec(`set local role ${who ? 'authenticated' : 'anon'}`);
    const placeholders = args.map((_, i) => `$${i + 1}`).join(', ');
    const { rows } = await tx.query(`select public.${fn}(${placeholders}) as val`, args);
    return rows[0].val;
  });
}

// 1. Guest ticket with valid PNG attachment + auto-detected section
const guestRes = await rpc(null, 'submit_support_ticket', [
  'contract',
  'contract',
  'در مرحله آپلود امضا پیام خطا نمایش داده شد.',
  null,
  'guest@example.test',
  'https://contract.panahpsych.ir/?invite=synthetic',
  'SyntheticTestAgent/1.0',
  '../evil\\screen.png',
  VALID_PNG_DATA_URL,
]);
assert.match(guestRes.ticket_code, /^PN-[A-F0-9]{8}$/);
assert.equal(guestRes.is_authenticated, false);

// Verify notify_owner trigger fired for guest ticket
assert.equal((await db.query('select count(*)::int as n from therapist_private.owner_events')).rows[0].n, 1);

// 2. Authenticated client ticket with JPEG attachment
const clientARes = await rpc(clientA, 'submit_support_ticket', [
  'landing',
  'assessments',
  'در آزمون DASS-21 هنگام ذخیره خطا رخ داد.',
  null,
  null,
  'https://panahpsych.ir/assessments/dass-21',
  'SyntheticTestAgent/1.0',
  'dass-error.jpg',
  VALID_JPEG_DATA_URL,
]);
assert.equal(clientARes.is_authenticated, true);

// 3. Therapist ticket with WebP attachment
const therapistRes = await rpc(therapist, 'submit_support_ticket', [
  'app',
  'booking',
  'ساعات کاری ذخیره نشد.',
  null,
  null,
  'https://app.panahpsych.ir/?section=schedule',
  'SyntheticTestAgent/1.0',
  'schedule.webp',
  VALID_WEBP_DATA_URL,
]);
assert.equal(therapistRes.is_authenticated, true);

// 4. Reject SVG, fake WebP (RIFF/AVI), invalid URL scheme, short description, invalid source/category
await assert.rejects(
  rpc(null, 'submit_support_ticket', [
    'landing', 'general', 'توضیح آزمایشی معتبر', null, null, null, null,
    'xss.svg', 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>').toString('base64'),
  ]),
  /invalid_attachment_type/,
);
// Oversized (>2 MB decoded) must be rejected
const bigJpegBytes = Buffer.alloc(2100000, 0);
bigJpegBytes[0] = 0xff;
bigJpegBytes[1] = 0xd8;
bigJpegBytes[2] = 0xff;
await assert.rejects(
  rpc(null, 'submit_support_ticket', [
    'landing', 'general', 'توضیح آزمایشی معتبر', null, null, null, null,
    'huge.jpg', `data:image/jpeg;base64,${bigJpegBytes.toString('base64')}`,
  ]),
  /invalid_attachment_size/,
);
// Realistic ~500KB JPEG must succeed quickly
const medJpegBytes = Buffer.alloc(500000, 1);
medJpegBytes[0] = 0xff;
medJpegBytes[1] = 0xd8;
medJpegBytes[2] = 0xff;
const medStart = Date.now();
const medRes = await rpc(null, 'submit_support_ticket', [
  'landing', 'booking', 'تست آپلود تصویر ۵۰۰ کیلوبایتی.', null, 'med@example.test',
  'https://panahpsych.ir/booking', 'SyntheticTestAgent/1.0',
  'screenshot.jpg', `data:image/jpeg;base64,${medJpegBytes.toString('base64')}`,
]);
assert.ok(Date.now() - medStart < 5000, '500KB image validation should be fast');
const medDetails = await rpc(owner, 'panah_ticket_details', [medRes.id]);
assert.equal(medDetails.messages[0].attachments[0].byte_size, 500000);
await assert.rejects(
  rpc(null, 'submit_support_ticket', [
    'landing', 'general', 'توضیح آزمایشی معتبر', null, null, null, null,
    'fake.webp', FAKE_WEBP_DATA_URL,
  ]),
  /invalid_attachment_type/,
);
await assert.rejects(
  rpc(null, 'submit_support_ticket', ['landing', 'general', 'کوت']),
  /invalid_body/,
);
await assert.rejects(
  rpc(null, 'submit_support_ticket', ['evil', 'general', 'توضیح آزمایشی معتبر']),
  /invalid_source/,
);
await assert.rejects(
  rpc(null, 'submit_support_ticket', ['landing', 'bad_cat', 'توضیح آزمایشی معتبر']),
  /invalid_category/,
);

// javascript: URL must be scrubbed to null instead of stored
const xssUrlRes = await rpc(null, 'submit_support_ticket', [
  'landing', 'general', 'بررسی پاک‌سازی آدرس صفحه.', null, 'safe@example.test', 'javascript:alert(1)',
]);
const xssUrlDetail = await rpc(owner, 'panah_ticket_details', [xssUrlRes.id]);
assert.equal(xssUrlDetail.page_url, null);

// 5. Strict authorization checks
// Guest cannot list tickets or call admin RPCs
await assert.rejects(rpc(null, 'list_my_support_tickets'));
await assert.rejects(rpc(null, 'panah_ticket_details', [guestRes.id]));
await assert.rejects(rpc(null, 'panah_ticket_messages', [guestRes.id]));
await assert.rejects(rpc(null, 'panah_ops', ['tickets']));

// Client A can list own ticket & fetch own attachment, but NOT client B's or guest's or admin RPCs
const myTicketsA = await rpc(clientA, 'list_my_support_tickets');
assert.equal(myTicketsA.length, 1);
assert.equal(myTicketsA[0].ticket_code, clientARes.ticket_code);
const attIdA = myTicketsA[0].messages[0].attachments[0].id;
const attDataA = await rpc(clientA, 'get_my_support_ticket_attachment', [attIdA]);
assert.equal(attDataA.mime_type, 'image/jpeg');

const myTicketsB = await rpc(clientB, 'list_my_support_tickets');
assert.equal(myTicketsB.length, 0);
assert.equal(await rpc(clientB, 'get_my_support_ticket_attachment', [attIdA]), null);
await assert.rejects(rpc(clientB, 'panah_ticket_attachment', [attIdA]));
await assert.rejects(rpc(therapist, 'panah_ticket_details', [guestRes.id]));
await assert.rejects(rpc(therapist, 'panah_ticket_attachment', [attIdA]));

// Direct table access must fail for anon and authenticated
await assert.rejects(
  db.transaction(async (tx) => {
    await tx.exec('set local role authenticated');
    await tx.query('select * from therapist_private.support_ticket_attachments');
  }),
);
await assert.rejects(
  db.transaction(async (tx) => {
    await tx.exec('set local role anon');
    await tx.query('select * from therapist_private.support_tickets');
  }),
);

// 6. Owner can inspect guest & user tickets, sanitized filename, attachments, and reply
const guestDetails = await rpc(owner, 'panah_ticket_details', [guestRes.id]);
assert.equal(guestDetails.is_guest, true);
assert.equal(guestDetails.contact, 'guest@example.test');
assert.equal(guestDetails.source, 'contract');
assert.equal(guestDetails.category, 'contract');
assert.equal(guestDetails.messages[0].attachments.length, 1);
assert.equal(guestDetails.messages[0].attachments[0].file_name, '..evilscreen.png');

const guestAttId = guestDetails.messages[0].attachments[0].id;
const guestAtt = await rpc(owner, 'panah_ticket_attachment', [guestAttId]);
assert.equal(guestAtt.mime_type, 'image/png');
assert.equal(guestAtt.data_url, VALID_PNG_DATA_URL);

// Verify panah_ticket_messages backward compatibility + attachment metadata
const guestMsgs = await rpc(owner, 'panah_ticket_messages', [guestRes.id]);
assert.equal(guestMsgs.length, 1);
assert.equal(guestMsgs[0].attachments[0].id, guestAttId);
assert.equal('data_url' in guestMsgs[0].attachments[0], false);

// Verify ops_rows enriches tickets without leaking base64 payload
const opsList = await rpc(owner, 'panah_ops', ['tickets', guestRes.ticket_code]);
assert.equal(opsList.count, 1);
assert.match(opsList.rows[0].detail, /دارای تصویر پیوست/);
assert.match(opsList.rows[0].ref, new RegExp(guestRes.ticket_code));

// Verify owner reply works on guest ticket
await rpc(owner, 'panah_ticket_reply', [guestRes.id, 'بررسی شد، لطفاً دوباره تلاش کنید.']);
const afterReply = await rpc(owner, 'panah_ticket_details', [guestRes.id]);
assert.equal(afterReply.status, 'answered');
assert.equal(afterReply.messages.length, 2);

// 7. Legacy 3-arg create_support_ticket still works for authenticated users with new category
const legacyId = await rpc(clientB, 'create_support_ticket', ['سوال کارگاه', 'workshops', 'متن آزمایشی کارگاه']);
assert.equal(typeof legacyId, 'string');
const myTicketsB2 = await rpc(clientB, 'list_my_support_tickets');
assert.equal(myTicketsB2.length, 1);
assert.equal(myTicketsB2[0].category, 'workshops');

// 8. Rate limiting for guest with same contact (max 8/hour; we already sent 1 for rate@example.test below)
for (let i = 0; i < 8; i++) {
  await rpc(null, 'submit_support_ticket', ['landing', 'general', `تست محدودیت نرخ شماره ${i}`, null, 'rate@example.test']);
}
await assert.rejects(
  rpc(null, 'submit_support_ticket', ['landing', 'general', 'این باید مسدود شود', null, 'rate@example.test']),
  /rate_limited/,
);

// 9. Verify notify_owner trigger only fires on user messages, not admin replies
// Total tickets submitted = guest(1) + clientA(1) + therapist(1) + med(1) + xssUrl(1) + legacy(1) + rate(8) = 14
assert.equal((await db.query('select count(*)::int as n from therapist_private.owner_events')).rows[0].n, 14);

console.log('support-tickets v2 PGlite checks passed (all 9 suites).');
