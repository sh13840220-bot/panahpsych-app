-- Support tickets v2: guest + authenticated submissions across all PANAH portals,
-- expanded auto-detected section categories, tracking codes, and private image attachments.
begin;

alter table therapist_private.support_tickets
  alter column user_id drop not null,
  add column if not exists source text not null default 'landing',
  add column if not exists contact text null,
  add column if not exists page_url text null,
  add column if not exists user_agent text null,
  add column if not exists ticket_code text not null default ('PN-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)));

alter table therapist_private.support_tickets
  drop constraint if exists support_tickets_category_check,
  drop constraint if exists support_tickets_source_check,
  drop constraint if exists support_tickets_contact_check,
  drop constraint if exists support_tickets_page_url_check,
  drop constraint if exists support_tickets_user_agent_check;

alter table therapist_private.support_tickets
  add constraint support_tickets_category_check
    check (category in (
      'general', 'booking', 'payment', 'assessments', 'articles',
      'workshops', 'surveys', 'collaboration', 'contract', 'account',
      'therapist_panel', 'admin_panel', 'technical', 'other'
    )),
  add constraint support_tickets_source_check
    check (source in ('landing', 'app', 'contract', 'admin')),
  add constraint support_tickets_contact_check
    check (contact is null or length(contact) <= 150),
  add constraint support_tickets_page_url_check
    check (page_url is null or length(page_url) <= 500),
  add constraint support_tickets_user_agent_check
    check (user_agent is null or length(user_agent) <= 400);

create unique index if not exists idx_support_tickets_code
  on therapist_private.support_tickets (ticket_code);
create index if not exists idx_support_tickets_source_created
  on therapist_private.support_tickets (source, created_at desc);
create index if not exists idx_support_tickets_created
  on therapist_private.support_tickets (created_at desc);

alter table therapist_private.support_ticket_messages
  alter column sender_id drop not null;

alter table therapist_private.support_ticket_messages
  drop constraint if exists support_ticket_messages_sender_role_id_check;
alter table therapist_private.support_ticket_messages
  add constraint support_ticket_messages_sender_role_id_check
    check (sender_role = 'user' or sender_id is not null);

-- Private table for ticket image attachments (never exposed publicly or in list views)
create table if not exists therapist_private.support_ticket_attachments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references therapist_private.support_tickets(id) on delete cascade,
  message_id uuid not null references therapist_private.support_ticket_messages(id) on delete cascade,
  file_name text null check (file_name is null or length(file_name) <= 120),
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  byte_size integer not null check (byte_size > 0 and byte_size <= 2097152),
  data_url text not null check (length(data_url) <= 2800000),
  created_at timestamptz not null default now()
);

create index if not exists idx_support_ticket_attachments_ticket
  on therapist_private.support_ticket_attachments (ticket_id);
create index if not exists idx_support_ticket_attachments_message
  on therapist_private.support_ticket_attachments (message_id);

alter table therapist_private.support_ticket_attachments enable row level security;
revoke all on therapist_private.support_ticket_attachments from public, anon, authenticated;

-- Internal helpers
create or replace function therapist_private.support_category_label(p_category text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_category
    when 'general' then 'پشتیبانی عمومی'
    when 'booking' then 'نوبت‌دهی و رزرو'
    when 'payment' then 'پرداخت و امور مالی'
    when 'assessments' then 'آزمون‌های روان‌شناسی'
    when 'articles' then 'مقالات و نویسندگی'
    when 'workshops' then 'کارگاه‌های آموزشی'
    when 'surveys' then 'پرسشنامه‌های دانشجویی'
    when 'collaboration' then 'درخواست همکاری'
    when 'contract' then 'قرارداد همکاری'
    when 'account' then 'حساب کاربری و ورود'
    when 'therapist_panel' then 'پنل درمانگران'
    when 'admin_panel' then 'پنل مدیریت'
    when 'technical' then 'مشکل فنی'
    else 'سایر موارد'
  end;
$$;

create or replace function therapist_private.store_support_attachment(
  p_ticket_id uuid,
  p_message_id uuid,
  p_file_name text,
  p_data_url text
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_raw text := trim(coalesce(p_data_url, ''));
  v_mime text;
  v_b64 text;
  v_bytes bytea;
  v_size integer;
  v_eq_pos integer;
  v_clean_name text;
  v_att_id uuid;
begin
  if length(v_raw) > 2800000 then
    raise exception 'invalid_attachment_size';
  end if;

  if v_raw ~ '^data:image/jpeg;base64,/9j/' then
    v_mime := 'image/jpeg';
  elsif v_raw ~ '^data:image/png;base64,iVBORw0KGgo' then
    v_mime := 'image/png';
  elsif v_raw ~ '^data:image/webp;base64,UklGR' then
    v_mime := 'image/webp';
  else
    raise exception 'invalid_attachment_type';
  end if;

  if length(v_raw) < 64 then
    raise exception 'invalid_attachment_size';
  end if;

  v_b64 := split_part(v_raw, ',', 2);
  if v_b64 = '' or v_b64 ~ '[^A-Za-z0-9+/=]' then
    raise exception 'invalid_attachment_data';
  end if;

  v_eq_pos := position('=' in v_b64);
  if v_eq_pos > 0 and v_eq_pos < length(v_b64) - 1 then
    raise exception 'invalid_attachment_data';
  end if;

  begin
    v_bytes := decode(v_b64, 'base64');
  exception when others then
    raise exception 'invalid_attachment_data';
  end;

  v_size := octet_length(v_bytes);
  if v_size <= 0 or v_size > 2097152 then
    raise exception 'invalid_attachment_size';
  end if;

  -- Confirm exact binary magic headers match the declared MIME type
  if v_mime = 'image/jpeg' then
    if substring(v_bytes from 1 for 3) <> decode('ffd8ff', 'hex') then
      raise exception 'invalid_attachment_type';
    end if;
  elsif v_mime = 'image/png' then
    if substring(v_bytes from 1 for 8) <> decode('89504e470d0a1a0a', 'hex') then
      raise exception 'invalid_attachment_type';
    end if;
  elsif v_mime = 'image/webp' then
    if substring(v_bytes from 1 for 4) <> decode('52494646', 'hex')
       or substring(v_bytes from 9 for 4) <> decode('57454250', 'hex') then
      raise exception 'invalid_attachment_type';
    end if;
  end if;

  v_clean_name := nullif(
    left(
      trim(regexp_replace(coalesce(p_file_name, ''), '[[:cntrl:]/\\]+', '', 'g')),
      120
    ),
    ''
  );

  insert into therapist_private.support_ticket_attachments (
    ticket_id, message_id, file_name, mime_type, byte_size, data_url
  )
  values (
    p_ticket_id, p_message_id, v_clean_name, v_mime, v_size, v_raw
  )
  returning id into v_att_id;

  return v_att_id;
end $$;

revoke all on function
  therapist_private.support_category_label(text),
  therapist_private.store_support_attachment(uuid, uuid, text, text)
from public, anon, authenticated;

-- Unified RPC for submitting support tickets (guests and signed-in users across all portals)
create or replace function public.submit_support_ticket(
  p_source text,
  p_category text,
  p_description text,
  p_subject text default null,
  p_contact text default null,
  p_page_url text default null,
  p_user_agent text default null,
  p_attachment_name text default null,
  p_attachment_data_url text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_source text := lower(trim(coalesce(p_source, '')));
  v_category text := lower(trim(coalesce(p_category, 'general')));
  v_desc text := trim(coalesce(p_description, ''));
  v_subject text := trim(coalesce(p_subject, ''));
  v_contact text := nullif(left(trim(coalesce(p_contact, '')), 150), '');
  v_url_raw text := nullif(left(trim(coalesce(p_page_url, '')), 500), '');
  v_url text := case when v_url_raw ~ '^(https?://|/)' then v_url_raw else null end;
  v_ua text := nullif(left(trim(coalesce(p_user_agent, '')), 400), '');
  v_ticket_id uuid := gen_random_uuid();
  v_ticket_code text;
  v_msg_id uuid;
begin
  if v_source not in ('landing', 'app', 'contract', 'admin') then
    raise exception 'invalid_source';
  end if;

  if v_category not in (
    'general', 'booking', 'payment', 'assessments', 'articles',
    'workshops', 'surveys', 'collaboration', 'contract', 'account',
    'therapist_panel', 'admin_panel', 'technical', 'other'
  ) then
    raise exception 'invalid_category';
  end if;

  if length(v_desc) < 5 or length(v_desc) > 2000 then
    raise exception 'invalid_body';
  end if;

  if length(v_subject) < 3 then
    v_subject := 'پشتیبانی · ' || therapist_private.support_category_label(v_category);
  elsif length(v_subject) > 200 then
    v_subject := left(v_subject, 200);
  end if;

  -- Abuse throttling
  if v_uid is not null then
    if (
      select count(*) from therapist_private.support_tickets
      where user_id = v_uid and created_at >= now() - interval '1 hour'
    ) >= 15 then
      raise exception 'rate_limited';
    end if;
  else
    if v_contact is not null and (
      select count(*) from therapist_private.support_tickets
      where user_id is null
        and lower(contact) = lower(v_contact)
        and created_at >= now() - interval '1 hour'
    ) >= 8 then
      raise exception 'rate_limited';
    end if;
    if (
      select count(*) from therapist_private.support_tickets
      where user_id is null and created_at >= now() - interval '1 hour'
    ) >= 120 then
      raise exception 'rate_limited';
    end if;
  end if;

  v_ticket_code := 'PN-' || upper(substr(replace(v_ticket_id::text, '-', ''), 1, 8));

  insert into therapist_private.support_tickets (
    id, user_id, subject, category, status, source, contact, page_url, user_agent, ticket_code
  )
  values (
    v_ticket_id, v_uid, v_subject, v_category, 'open', v_source, v_contact, v_url, v_ua, v_ticket_code
  );

  insert into therapist_private.support_ticket_messages (
    ticket_id, sender_id, sender_role, body
  )
  values (
    v_ticket_id, v_uid, 'user', v_desc
  )
  returning id into v_msg_id;

  if nullif(trim(coalesce(p_attachment_data_url, '')), '') is not null then
    perform therapist_private.store_support_attachment(
      v_ticket_id,
      v_msg_id,
      p_attachment_name,
      p_attachment_data_url
    );
  end if;

  return jsonb_build_object(
    'id', v_ticket_id,
    'ticket_code', v_ticket_code,
    'is_authenticated', (v_uid is not null)
  );
end $$;

revoke all on function public.submit_support_ticket(text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.submit_support_ticket(text, text, text, text, text, text, text, text, text) to anon, authenticated;

-- Keep legacy 3-arg RPC compatible with expanded categories
create or replace function public.create_support_ticket(
  p_subject text,
  p_category text,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_subject text := trim(coalesce(p_subject, ''));
  v_body text := trim(coalesce(p_body, ''));
  v_ticket_id uuid := gen_random_uuid();
  v_ticket_code text;
begin
  if v_uid is null then raise exception 'unauthorized'; end if;
  if p_category not in (
    'general', 'booking', 'payment', 'assessments', 'articles',
    'workshops', 'surveys', 'collaboration', 'contract', 'account',
    'therapist_panel', 'admin_panel', 'technical', 'other'
  ) then
    raise exception 'invalid_category';
  end if;
  if length(v_subject) < 3 or length(v_subject) > 200 then
    raise exception 'invalid_subject';
  end if;
  if length(v_body) < 1 or length(v_body) > 2000 then
    raise exception 'invalid_body';
  end if;

  v_ticket_code := 'PN-' || upper(substr(replace(v_ticket_id::text, '-', ''), 1, 8));

  insert into therapist_private.support_tickets (id, user_id, subject, category, status, source, ticket_code)
  values (v_ticket_id, v_uid, v_subject, p_category, 'open', 'landing', v_ticket_code);

  insert into therapist_private.support_ticket_messages (ticket_id, sender_id, sender_role, body)
  values (v_ticket_id, v_uid, 'user', v_body);

  return v_ticket_id;
end $$;

-- Update user ticket listing with ticket_code, source, page_url, and attachment metadata
create or replace function public.list_my_support_tickets()
returns jsonb
language plpgsql
security definer
stable
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'unauthorized'; end if;
  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', t.id,
        'ticket_code', t.ticket_code,
        'subject', t.subject,
        'category', t.category,
        'source', t.source,
        'page_url', t.page_url,
        'status', t.status,
        'created_at', t.created_at,
        'updated_at', t.updated_at,
        'messages', coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'id', m.id,
              'sender_role', m.sender_role,
              'body', m.body,
              'created_at', m.created_at,
              'attachments', coalesce((
                select jsonb_agg(
                  jsonb_build_object(
                    'id', a.id,
                    'file_name', a.file_name,
                    'mime_type', a.mime_type,
                    'byte_size', a.byte_size
                  ) order by a.created_at asc
                )
                from therapist_private.support_ticket_attachments a
                where a.message_id = m.id
              ), '[]'::jsonb)
            ) order by m.created_at asc
          )
          from therapist_private.support_ticket_messages m
          where m.ticket_id = t.id
        ), '[]'::jsonb)
      ) order by t.updated_at desc
    )
    from therapist_private.support_tickets t
    where t.user_id = v_uid
  ), '[]'::jsonb);
end $$;

-- User RPC: read attachment belonging strictly to own ticket
create or replace function public.get_my_support_ticket_attachment(p_attachment_id uuid)
returns jsonb
language plpgsql
security definer
stable
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'unauthorized'; end if;
  return (
    select jsonb_build_object(
      'id', a.id,
      'file_name', a.file_name,
      'mime_type', a.mime_type,
      'byte_size', a.byte_size,
      'data_url', a.data_url
    )
    from therapist_private.support_ticket_attachments a
    join therapist_private.support_tickets t on t.id = a.ticket_id
    where a.id = p_attachment_id and t.user_id = v_uid
  );
end $$;

-- Admin RPC: messages with attachment metadata
create or replace function public.panah_ticket_messages(p_ticket_id uuid)
returns jsonb
language plpgsql
security definer
stable
set search_path = ''
as $$
begin
  perform therapist_private.actor(true);
  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', m.id,
        'sender_role', m.sender_role,
        'body', m.body,
        'created_at', m.created_at,
        'attachments', coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'id', a.id,
              'file_name', a.file_name,
              'mime_type', a.mime_type,
              'byte_size', a.byte_size
            ) order by a.created_at asc
          )
          from therapist_private.support_ticket_attachments a
          where a.message_id = m.id
        ), '[]'::jsonb)
      ) order by m.created_at asc
    )
    from therapist_private.support_ticket_messages m
    where m.ticket_id = p_ticket_id
  ), '[]'::jsonb);
end $$;

-- Admin RPC: full ticket metadata + messages (without inline base64 blobs)
create or replace function public.panah_ticket_details(p_ticket_id uuid)
returns jsonb
language plpgsql
security definer
stable
set search_path = ''
as $$
begin
  perform therapist_private.actor(true);
  return (
    select jsonb_build_object(
      'id', t.id,
      'ticket_code', t.ticket_code,
      'subject', t.subject,
      'category', t.category,
      'status', t.status,
      'source', t.source,
      'contact', t.contact,
      'page_url', t.page_url,
      'user_agent', t.user_agent,
      'is_guest', (t.user_id is null),
      'user_name', nullif(p.full_name, ''),
      'user_email', p.email,
      'created_at', t.created_at,
      'updated_at', t.updated_at,
      'messages', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', m.id,
            'sender_role', m.sender_role,
            'body', m.body,
            'created_at', m.created_at,
            'attachments', coalesce((
              select jsonb_agg(
                jsonb_build_object(
                  'id', a.id,
                  'file_name', a.file_name,
                  'mime_type', a.mime_type,
                  'byte_size', a.byte_size
                ) order by a.created_at asc
              )
              from therapist_private.support_ticket_attachments a
              where a.message_id = m.id
            ), '[]'::jsonb)
          ) order by m.created_at asc
        )
        from therapist_private.support_ticket_messages m
        where m.ticket_id = t.id
      ), '[]'::jsonb)
    )
    from therapist_private.support_tickets t
    left join public.profiles p on p.id = t.user_id
    where t.id = p_ticket_id
  );
end $$;

-- Admin RPC: fetch private attachment image payload on demand
create or replace function public.panah_ticket_attachment(p_attachment_id uuid)
returns jsonb
language plpgsql
security definer
stable
set search_path = ''
as $$
begin
  perform therapist_private.actor(true);
  return (
    select jsonb_build_object(
      'id', a.id,
      'file_name', a.file_name,
      'mime_type', a.mime_type,
      'byte_size', a.byte_size,
      'data_url', a.data_url
    )
    from therapist_private.support_ticket_attachments a
    where a.id = p_attachment_id
  );
end $$;

revoke all on function
  public.create_support_ticket(text, text, text),
  public.list_my_support_tickets(),
  public.get_my_support_ticket_attachment(uuid),
  public.panah_ticket_messages(uuid),
  public.panah_ticket_details(uuid),
  public.panah_ticket_attachment(uuid)
from public, anon;

grant execute on function
  public.create_support_ticket(text, text, text),
  public.list_my_support_tickets(),
  public.get_my_support_ticket_attachment(uuid),
  public.panah_ticket_messages(uuid),
  public.panah_ticket_details(uuid),
  public.panah_ticket_attachment(uuid)
to authenticated;

-- Update therapist_private.ops_rows: preserve all branches verbatim, enrich 'tickets' branch
create or replace view therapist_private.ops_rows as
 SELECT 'payments'::text AS section,
    b.id::text AS id,
    b.created_at AS stamp,
    b.client_name AS title,
    b.therapist AS detail,
        CASE
            WHEN b.status = 'waiting'::text AND b.expires_at <= now() THEN 'expired'::text
            ELSE b.status
        END AS state,
    b.fee_toman::bigint AS amount,
    b.tracking_code AS ref,
    b.starts_at AS visit
   FROM public.booking_payments b
UNION ALL
 SELECT 'gateways'::text AS section,
    b.id::text AS id,
    z.created_at AS stamp,
    b.client_name AS title,
    'زیبال'::text AS detail,
    COALESCE(z.outcome, 'unverified'::text) AS state,
    z.amount / 10 AS amount,
    z.track AS ref,
    b.starts_at AS visit
   FROM public.zibal_attempts z
     JOIN public.booking_payments b ON b.id = z.payment_id
UNION ALL
 SELECT 'gateways'::text AS section,
    d.provider_id::text AS id,
    b.created_at AS stamp,
    b.client_name AS title,
    'دیجی‌پی'::text AS detail,
        CASE
            WHEN d.verified_at IS NULL THEN 'unverified'::text
            WHEN b.status = 'confirmed'::text AND b.tracking_code = d.tracking THEN 'confirmed'::text
            ELSE 'manual'::text
        END AS state,
    d.amount / 10 AS amount,
    d.tracking AS ref,
    b.starts_at AS visit
   FROM public.digipay_attempts d
     JOIN public.booking_payments b ON b.id = d.payment_id
UNION ALL
 SELECT 'clients'::text AS section,
    p.id::text AS id,
    p.created_at AS stamp,
    COALESCE(NULLIF(p.full_name, ''::text), 'بدون نام'::text) AS title,
    p.email AS detail,
        CASE
            WHEN (EXISTS ( SELECT
               FROM therapist_private.booking_pauses
              WHERE booking_pauses.user_id = p.id)) THEN 'paused'::text
            WHEN x.n > 0 THEN 'booked'::text
            ELSE 'registered'::text
        END AS state,
    x.total AS amount,
    x.n::text AS ref,
    x.last_visit AS visit
   FROM public.profiles p
     CROSS JOIN LATERAL ( SELECT count(*) AS n,
            sum(booking_payments.fee_toman) AS total,
            max(booking_payments.starts_at) AS last_visit
           FROM public.booking_payments
          WHERE booking_payments.client_id = p.id AND booking_payments.status = 'confirmed'::text) x
  WHERE NOT (EXISTS ( SELECT
           FROM public.psychologists
          WHERE psychologists.id = p.id)) AND NOT (EXISTS ( SELECT
           FROM public.admin_users
          WHERE admin_users.user_id = p.id))
UNION ALL
 SELECT 'team'::text AS section,
    p.id::text AS id,
    p.created_at AS stamp,
    p.full_name AS title,
    p.specialty AS detail,
    p.status AS state,
    NULL::bigint AS amount,
        CASE
            WHEN p.must_change_password THEN 'تعیین رمز'::text
            WHEN d.completed_at IS NULL THEN 'پروفایل ناقص'::text
            ELSE 'پروفایل کامل'::text
        END AS ref,
    NULL::timestamp with time zone AS visit
   FROM public.psychologists p
     LEFT JOIN therapist_private.details d ON d.owner_id = p.id
UNION ALL
 SELECT 'visits'::text AS section,
    s.id::text AS id,
    s.starts_at AS stamp,
    p.full_name AS title,
    concat_ws(' · '::text, s.kind, s.duration_minutes, s.client_name) AS detail,
        CASE
            WHEN s.client_id IS NOT NULL THEN 'booked'::text
            WHEN (EXISTS ( SELECT
               FROM public.booking_payments b
              WHERE b.slot_id = s.id AND (b.status = 'review'::text OR b.status = 'waiting'::text AND b.expires_at > now()))) THEN 'held'::text
            WHEN s.starts_at <= now() THEN 'expired'::text
            WHEN s.is_open THEN 'open'::text
            ELSE 'closed'::text
        END AS state,
    NULL::bigint AS amount,
    o.name AS ref,
    NULL::timestamp with time zone AS visit
   FROM public.appointment_slots s
     JOIN public.psychologists p ON s.psychologist_id = p.id
     LEFT JOIN public.visit_offices o ON o.id = s.office_id
UNION ALL
 SELECT 'rates'::text AS section,
    concat_ws('/'::text, p.id, r.kind, r.duration_minutes) AS id,
    NULL::timestamp with time zone AS stamp,
    p.full_name AS title,
    r.kind AS detail,
    p.status AS state,
    r.fee_toman AS amount,
    r.duration_minutes::text AS ref,
    NULL::timestamp with time zone AS visit
   FROM public.visit_rates r
     JOIN public.psychologists p ON p.id = r.psychologist_id
UNION ALL
 SELECT 'offices'::text AS section,
    o.id::text AS id,
    NULL::timestamp with time zone AS stamp,
    p.full_name AS title,
    o.name AS detail,
    p.status AS state,
    NULL::bigint AS amount,
    concat_ws('، '::text, o.city, o.address) AS ref,
    NULL::timestamp with time zone AS visit
   FROM public.visit_offices o
     JOIN public.psychologists p ON o.psychologist_id = p.id
UNION ALL
 SELECT 'contracts'::text AS section,
    c.id::text AS id,
    c.created_at AS stamp,
    c.full_name AS title,
    concat_ws(' · '::text,
        CASE
            WHEN ia.contract_id IS NOT NULL OR la.verification_method = 'jibit_biometric'::text THEN '✓ تأیید بایومتریک جیبیت'::text
            WHEN la.verification_method = 'abroad_photo'::text THEN 'عکس امضادار (خارج از کشور)'::text
            ELSE 'امضای تصویری'::text
        END,
        CASE
            WHEN COALESCE(c.national_id, ''::text) <> ''::text THEN 'کد ملی '::text || c.national_id
            ELSE NULL::text
        END, NULLIF(c.phone, ''::text),
        CASE
            WHEN acct.status = 'active'::text THEN 'حساب فعال دارد'::text
            WHEN acct.status = 'inactive'::text THEN 'حساب غیرفعال دارد'::text
            ELSE NULL::text
        END) AS detail,
        CASE
            WHEN c.is_approved THEN 'approved'::text
            ELSE 'pending'::text
        END AS state,
    NULL::bigint AS amount,
    COALESCE(la.verification_reference, ia.verification_reference) AS ref,
    NULL::timestamp with time zone AS visit
   FROM public.contracts c
     LEFT JOIN contract_private.intake_acceptances ia ON ia.contract_id = c.id::text
     LEFT JOIN contract_private.legal_archives la ON la.contract_id = c.id
     LEFT JOIN LATERAL ( SELECT p.status
           FROM public.psychologists p
             JOIN auth.users u ON u.id = p.id
          WHERE lower(TRIM(BOTH FROM COALESCE(u.email, ''::text::character varying))) = lower(TRIM(BOTH FROM c.email))
          ORDER BY (p.status = 'active'::text) DESC
         LIMIT 1) acct ON true
UNION ALL
 SELECT 'tickets'::text AS section,
    t.id::text AS id,
    t.updated_at AS stamp,
    t.subject AS title,
    concat_ws(' · '::text,
      COALESCE(NULLIF(p.full_name, ''::text), p.email, NULLIF(t.contact, ''::text), 'کاربر مهمان'::text),
      t.category,
      t.source,
      CASE WHEN EXISTS (
        SELECT 1 FROM therapist_private.support_ticket_attachments a WHERE a.ticket_id = t.id
      ) THEN 'دارای تصویر پیوست'::text ELSE NULL::text END
    ) AS detail,
    t.status AS state,
    NULL::bigint AS amount,
    concat_ws(' · '::text, t.ticket_code, COALESCE(p.email, t.contact)) AS ref,
    NULL::timestamp with time zone AS visit
   FROM therapist_private.support_tickets t
     LEFT JOIN public.profiles p ON p.id = t.user_id
UNION ALL
 SELECT 'bugs'::text AS section,
    b.id::text AS id,
    b.created_at AS stamp,
    b.category AS title,
    concat_ws(' · '::text, b.description, NULLIF(b.contact, ''::text), NULLIF(b.page_url, ''::text)) AS detail,
    b.status AS state,
    NULL::bigint AS amount,
    b.source AS ref,
    NULL::timestamp with time zone AS visit
   FROM therapist_private.bug_reports b
UNION ALL
 SELECT 'log'::text AS section,
    ops_log.id::text AS id,
    ops_log.created_at AS stamp,
    ops_log.event AS title,
    ops_log.note AS detail,
    'logged'::text AS state,
    NULL::bigint AS amount,
    ops_log.target AS ref,
    NULL::timestamp with time zone AS visit
   FROM therapist_private.ops_log;

revoke all on therapist_private.ops_rows from public, anon, authenticated;

commit;
