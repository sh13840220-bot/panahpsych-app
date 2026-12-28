-- Operations summary queue, PCOIRAN license check input, psychologist onboarding helpers, and annual contract renewal support.

-- 1. Support annual contract renewals while preventing duplicate pending contracts per email.
alter table public.contracts drop constraint if exists contracts_email_key;
create unique index if not exists contracts_pending_email_unique_idx
  on public.contracts (lower(trim(email)))
  where is_approved is not true;

-- 2. Extend therapist_private.ops_rows so contracts display whether a psychologist account already exists.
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
        END,
        NULLIF(c.phone, ''::text),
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
     LEFT JOIN LATERAL (
       SELECT p.status
       FROM public.psychologists p
       JOIN auth.users u ON u.id = p.id
       WHERE lower(trim(COALESCE(u.email, ''::text))) = lower(trim(c.email))
       ORDER BY (p.status = 'active'::text) DESC
       LIMIT 1
     ) acct ON true
UNION ALL
 SELECT 'tickets'::text AS section,
    t.id::text AS id,
    t.updated_at AS stamp,
    t.subject AS title,
    concat_ws(' · '::text, COALESCE(NULLIF(p.full_name, ''::text), p.email, 'کاربر'::text), t.category) AS detail,
    t.status AS state,
    NULL::bigint AS amount,
    p.email AS ref,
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

-- 3. Add applications_pending & contracts_pending to public.panah_ops summary queue.
CREATE OR REPLACE FUNCTION public.panah_ops(
  area text,
  term text DEFAULT ''::text,
  filter_state text DEFAULT ''::text,
  page_no integer DEFAULT 0,
  since_date date DEFAULT NULL::date,
  until_date date DEFAULT NULL::date
)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 lo timestamptz := coalesce(since_date::timestamp at time zone 'Asia/Tehran','-infinity');
 hi timestamptz := coalesce((until_date+1)::timestamp at time zone 'Asia/Tehran','infinity');
begin
 perform therapist_private.actor(true);
 if area='summary' then
 return jsonb_build_object(
 'payments',(select count(*) from public.booking_payments where created_at>=lo and created_at<hi),
 'confirmed',(select count(*) from public.booking_payments where status='confirmed' and created_at>=lo and created_at<hi),
 'total',(select coalesce(sum(fee_toman),0) from public.booking_payments where status='confirmed' and created_at>=lo and created_at<hi),
 'clients',(select count(*) from therapist_private.ops_rows where section='clients' and stamp>=lo and stamp<hi),
 'team',(select count(*) from public.psychologists where status='active'),
 'visits',(select count(*) from public.appointment_slots where starts_at>=lo and starts_at<hi and client_id is not null),
 'tests',(select count(*) from public.assessment_results where completed_at>=lo and completed_at<hi),
 'contracts',(select count(*) from public.contracts where created_at>=lo and created_at<hi),
 'applications_pending',(select count(*) from contract_private.applications a where a.phase in ('pending','revised') and not exists(select 1 from public.contracts c where lower(trim(c.email))=lower(trim(a.form->>'ایمیل')) and (c.is_approved is not true or (a.approved_at is not null and c.created_at>=a.approved_at)))),
 'contracts_pending',(select count(*) from public.contracts where is_approved is not true),
 'review',(select count(*) from public.booking_payments where status in ('review','late')),
 'bank',(select count(*) from therapist_private.requests where status='pending'),
 'manual',(select count(*) from therapist_private.ops_rows where section='gateways' and state='manual'),
 'bugs',(select count(*) from therapist_private.bug_reports where status in ('open','in_progress')),
 'tickets',(select count(*) from therapist_private.support_tickets where status='open'),
 'articles_queue',(select count(*) from therapist_private.articles where status in ('submitted','in_review')) +
   (select count(*) from therapist_private.article_comments where status='pending'),
 'articles_live',(select count(*) from therapist_private.articles where live is not null and published_at>=lo and published_at<hi),
 'trend',(select jsonb_agg(t order by t.day) from (
 select (created_at at time zone 'Asia/Tehran')::date as day,count(*) n,sum(fee_toman) total from public.booking_payments
 where status='confirmed' and created_at>=lo and created_at<hi group by 1 order by 1 desc limit 10) t));
 elsif area='site' then
 return (select jsonb_object_agg(key,value) from therapist_private.site_controls);
 elsif area='tests' then
 return jsonb_build_object('rows',coalesce((select jsonb_agg(t order by t.amount desc) from (
 select test_type id,test_type title,count(*) amount,count(distinct user_id)::text ref,max(completed_at) stamp
 from public.assessment_results where completed_at>=lo and completed_at<hi group by 1,2) t),'[]'));
 elsif area='income' then
 return jsonb_build_object('rows',coalesce((select jsonb_agg(t order by t.amount desc) from (
 select s.psychologist_id id,p.full_name title,count(*)::text ref,sum(b.fee_toman) amount from public.booking_payments b
 join public.appointment_slots s on s.id=b.slot_id join public.psychologists p on p.id=s.psychologist_id
 where b.status='confirmed' and b.created_at>=lo and b.created_at<hi group by 1,2) t),'[]'));
 end if;
 return (with matches as materialized (
 select * from therapist_private.ops_rows r where section=area
 and (stamp is null or (stamp>=lo and stamp<hi))
 and (filter_state='' or state=filter_state or (filter_state='attention' and state in ('review','late')))
 and (term='' or strpos(lower(concat_ws(' ',title,detail,ref,id)),lower(left(trim(term),100)))>0))
 select jsonb_build_object('count',(select count(*) from matches),'rows',coalesce((select jsonb_agg(t) from
 (select * from matches order by stamp desc,id limit 30 offset greatest(0,least(page_no,100000))*30) t),'[]')));
end $function$;

-- 4. Return license number alongside membership number for owner PCOIRAN registry verification.
CREATE OR REPLACE FUNCTION public.panah_owner_registry_input(application_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if auth.uid() is null or public.panah_owner() is not true then raise insufficient_privilege; end if;
 perform therapist_private.actor(true);
 return (
   select jsonb_build_object(
     'member', coalesce(form->>'شماره نظام روانشناسی', ''),
     'license', coalesce(form->>'شماره پروانه', ''),
     'applicant', coalesce(form->>'نام و نام خانوادگی', '')
   )
   from contract_private.applications
   where id = application_id
 );
end $function$;

-- 5. Service-role-only helpers for create-psychologist Edge Function.
CREATE OR REPLACE FUNCTION public.panah_psychologist_onboarding_lookup(
  p_contract_id uuid DEFAULT NULL,
  p_email text DEFAULT NULL
)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  c public.contracts;
  lookup_email text;
  app_specialty text;
  existing_user jsonb;
begin
  if p_contract_id is not null then
    select * into c from public.contracts where id = p_contract_id;
    if c.id is null then
      return jsonb_build_object('contract_found', false);
    end if;
    lookup_email := lower(trim(c.email));
  else
    lookup_email := lower(trim(coalesce(p_email, '')));
  end if;

  if lookup_email <> '' then
    select nullif(trim(coalesce(
      nullif(trim(a.form->>'زمینه تخصص'), ''),
      nullif(trim(a.form->>'رشته'), ''),
      ''
    )), '')
    into app_specialty
    from contract_private.applications a
    where lower(trim(coalesce(a.form->>'ایمیل', ''))) = lookup_email
    order by to_timestamp(a.source_stamp, 'MM/DD/YYYY HH24:MI:SS') desc
    limit 1;

    select jsonb_build_object(
      'id', u.id,
      'email', u.email,
      'is_psychologist', exists(select 1 from public.psychologists p where p.id = u.id),
      'is_admin', exists(select 1 from public.admin_users au where au.user_id = u.id)
    )
    into existing_user
    from auth.users u
    where lower(trim(coalesce(u.email, ''))) = lookup_email
    order by u.created_at asc
    limit 1;
  end if;

  return jsonb_build_object(
    'contract_found', c.id is not null,
    'contract', case when c.id is null then null else jsonb_build_object(
      'id', c.id,
      'full_name', c.full_name,
      'email', c.email,
      'phone', c.phone,
      'is_approved', coalesce(c.is_approved, false)
    ) end,
    'specialty', app_specialty,
    'existing_user', existing_user
  );
end $function$;
revoke all on function public.panah_psychologist_onboarding_lookup(uuid, text) from public, anon, authenticated;
grant execute on function public.panah_psychologist_onboarding_lookup(uuid, text) to service_role;

CREATE OR REPLACE FUNCTION public.panah_log_psychologist_created(
  p_actor_id uuid,
  p_psychologist_id uuid,
  p_note text
)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  insert into therapist_private.ops_log(actor_id, event, target, note)
  values (p_actor_id, 'team/created', p_psychologist_id::text, left(trim(coalesce(p_note, 'ساخت حساب درمانگر')), 400));
end $function$;
revoke all on function public.panah_log_psychologist_created(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.panah_log_psychologist_created(uuid, uuid, text) to service_role;
