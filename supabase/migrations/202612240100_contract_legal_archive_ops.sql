-- Synced from panahpsych-contract/supabase/migrations/202612240100_auto_jibit_biometric_kyc.sql
-- Admin panel contracts view + legal document retrieval RPC

create or replace view therapist_private.ops_rows as
select 'payments'::text as section,
  b.id::text as id,
  b.created_at as stamp,
  b.client_name as title,
  b.therapist as detail,
  case when b.status = 'waiting' and b.expires_at <= now() then 'expired' else b.status end as state,
  b.fee_toman::bigint as amount,
  b.tracking_code as ref,
  b.starts_at as visit
from public.booking_payments b
union all
select 'gateways', b.id::text, z.created_at, b.client_name, 'زیبال',
  coalesce(z.outcome, 'unverified'), z.amount / 10, z.track, b.starts_at
from public.zibal_attempts z join public.booking_payments b on b.id = z.payment_id
union all
select 'gateways', d.provider_id::text, b.created_at, b.client_name, 'دیجی‌پی',
  case when d.verified_at is null then 'unverified' when b.status = 'confirmed' and b.tracking_code = d.tracking then 'confirmed' else 'manual' end,
  d.amount / 10, d.tracking, b.starts_at
from public.digipay_attempts d join public.booking_payments b on b.id = d.payment_id
union all
select 'clients', p.id::text, p.created_at, coalesce(nullif(p.full_name, ''), 'بدون نام'), p.email,
  case when exists(select from therapist_private.booking_pauses where user_id = p.id) then 'paused' when x.n > 0 then 'booked' else 'registered' end,
  x.total, x.n::text, x.last_visit
from public.profiles p
cross join lateral (select count(*) n, sum(fee_toman) total, max(starts_at) last_visit from public.booking_payments where client_id = p.id and status = 'confirmed') x
where not exists(select from public.psychologists where id = p.id)
  and not exists(select from public.admin_users where user_id = p.id)
union all
select 'team', p.id::text, p.created_at, p.full_name, p.specialty, p.status, null,
  case when p.must_change_password then 'تعیین رمز' when d.completed_at is null then 'پروفایل ناقص' else 'پروفایل کامل' end, null
from public.psychologists p left join therapist_private.details d on d.owner_id = p.id
union all
select 'visits', s.id::text, s.starts_at, p.full_name, concat_ws(' · ', s.kind, s.duration_minutes, s.client_name),
  case when s.client_id is not null then 'booked'
       when exists(select from public.booking_payments b where b.slot_id = s.id and (b.status = 'review' or (b.status = 'waiting' and b.expires_at > now()))) then 'held'
       when s.starts_at <= now() then 'expired'
       when s.is_open then 'open' else 'closed' end,
  null, o.name, null
from public.appointment_slots s join public.psychologists p on s.psychologist_id = p.id left join public.visit_offices o on o.id = s.office_id
union all
select 'rates', concat_ws('/', p.id, r.kind, r.duration_minutes), null, p.full_name, r.kind, p.status, r.fee_toman, r.duration_minutes::text, null
from public.visit_rates r join public.psychologists p on p.id = r.psychologist_id
union all
select 'offices', o.id::text, null, p.full_name, o.name, p.status, null, concat_ws('، ', o.city, o.address), null
from public.visit_offices o join public.psychologists p on o.psychologist_id = p.id
union all
select 'contracts', c.id::text, c.created_at, c.full_name,
  concat_ws(' · ',
    case
      when ia.contract_id is not null or la.verification_method = 'jibit_biometric' then '✓ تأیید بایومتریک جیبیت'
      when la.verification_method = 'abroad_photo' then 'عکس امضادار (خارج از کشور)'
      else 'امضای تصویری'
    end,
    case when coalesce(c.national_id, '') <> '' then 'کد ملی ' || c.national_id else null end,
    nullif(c.phone, '')
  ),
  case when c.is_approved then 'approved' else 'pending' end,
  null::bigint,
  coalesce(la.verification_reference, ia.verification_reference),
  null::timestamptz
from public.contracts c
left join contract_private.intake_acceptances ia on ia.contract_id = c.id::text
left join contract_private.legal_archives la on la.contract_id = c.id
union all
select 'tickets', t.id::text, t.updated_at, t.subject,
  concat_ws(' · ', coalesce(nullif(p.full_name, ''), p.email, 'کاربر'), t.category),
  t.status, null, p.email, null
from therapist_private.support_tickets t left join profiles p on p.id = t.user_id
union all
select 'bugs', b.id::text, b.created_at, b.category,
  concat_ws(' · ', b.description, nullif(b.contact, ''), nullif(b.page_url, '')),
  b.status, null, b.source, null
from therapist_private.bug_reports b
union all
select 'log', id::text, created_at, event, note, 'logged', null, target, null
from therapist_private.ops_log;
revoke all on therapist_private.ops_rows from public, anon, authenticated;

create or replace function public.panah_contract_document(p_contract_id uuid)
 returns jsonb
 language plpgsql
 stable
 security definer
 set search_path to ''
as $function$
declare
  c public.contracts;
  st contract_private.signed_terms;
  ia contract_private.intake_acceptances;
  la contract_private.legal_archives;
begin
  perform therapist_private.actor(true);

  select * into strict c from public.contracts where id = p_contract_id;
  select * into st from contract_private.signed_terms where contract_id = p_contract_id::text limit 1;
  select * into ia from contract_private.intake_acceptances where contract_id = p_contract_id::text limit 1;
  select * into la from contract_private.legal_archives where contract_id = p_contract_id limit 1;

  return jsonb_build_object(
    'id', c.id,
    'full_name', c.full_name,
    'father_name', c.father_name,
    'national_id', c.national_id,
    'medical_id', c.medical_id,
    'phone', c.phone,
    'email', c.email,
    'sheba', c.sheba,
    'address', c.address,
    'is_approved', c.is_approved,
    'created_at', c.created_at,
    'has_pdf', coalesce(c.pdf_data, '') <> '',
    'pdf_data', c.pdf_data,
    'signature_data', c.signature_data,
    'signed_terms', case when st.receipt is null then null else jsonb_build_object(
      'receipt', st.receipt,
      'version', st.version,
      'starts', st.starts,
      'ends', st.ends,
      'legal_address', st.legal_address
    ) end,
    'acceptance', case when ia.invitation is null then null else jsonb_build_object(
      'accepted_at', ia.accepted_at,
      'verified_at', ia.verified_at,
      'verification_reference', ia.verification_reference,
      'version', ia.version
    ) end,
    'archive', case when la.contract_id is null then null else jsonb_build_object(
      'verification_method', la.verification_method,
      'verification_reference', la.verification_reference,
      'verified_at', la.verified_at,
      'verification_summary', la.verification_summary,
      'contract_snapshot', la.contract_snapshot,
      'document_sha256', la.document_sha256,
      'archived_at', la.archived_at
    ) end
  );
end
$function$;
revoke all on function public.panah_contract_document(uuid) from public, anon;
grant execute on function public.panah_contract_document(uuid) to authenticated;
