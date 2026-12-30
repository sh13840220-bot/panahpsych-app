-- Contract & admin review flow bugfixes (prepared for owner review before production apply):
-- 1. Include license_id in public.panah_contract_document(uuid) so legacy/non-archived contracts display it.
-- 2. Normalize Persian/Arabic digits, spaces, hyphens & IR prefix in public.partner_terms_v2(uuid) prefill
--    so read-only inputs never deadlock contract submission.
-- 3. Reject duplicate emails already used by other applications or contracts in public.partner_fix_v2(uuid, jsonb),
--    matching partner_action_v2(operation='email').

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
    'license_id', c.license_id,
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

create or replace function public.partner_terms_v2(ticket uuid)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  today date := (now() at time zone 'Asia/Tehran')::date;
  first_day date;
  next_day date;
  following date;
  year_no int;
  idx int;
  mm int;
  dd int;
  final_day date;
  prefix text;
  app_row contract_private.applications;
  inv_email text;
  draft_fields jsonb;
  raw_nat text;
  raw_sheba text;
begin
  select email into inv_email from contract_private.invites where token = ticket and expires_at > now();
  if inv_email is null then raise exception 'invalid'; end if;

  select * into app_row from contract_private.applications where invite = ticket;
  select y, d into strict year_no, first_day from contract_private.nowruz where d <= today order by d desc limit 1;
  select d into strict next_day from contract_private.nowruz where y = year_no + 1;
  select d into strict following from contract_private.nowruz where y = year_no + 2;
  idx := today - first_day;
  mm := case when idx < 186 then idx / 31 + 1 else (idx - 186) / 30 + 7 end;
  dd := case when idx < 186 then idx % 31 + 1 else (idx - 186) % 30 + 1 end;
  final_day := least(next_day + idx, following - 1);
  prefix := '/' || lpad(mm::text, 2, '0') || '/';

  select fields into draft_fields from contract_private.invite_drafts where invitation = ticket;

  raw_nat := regexp_replace(translate(trim(coalesce(app_row.form->>'کد ملی', '')), '۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩', '01234567890123456789'), '[\s-]', '', 'g');
  raw_sheba := regexp_replace(upper(regexp_replace(translate(trim(coalesce(app_row.form->>'شماره شبا', '')), '۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩', '01234567890123456789'), '[\s-]', '', 'g')), '^IR', '');

  return jsonb_build_object(
    'role', app_row.form->>'مسیر',
    'postal', (select postal from contract_private.terms where version = '2.0'),
    'version', '2.0',
    'starts', today,
    'ends', final_day,
    'start', year_no::text || prefix || lpad(dd::text, 2, '0'),
    'end', (year_no + 1)::text || prefix || lpad((dd - (next_day + idx - final_day))::text, 2, '0'),
    'prefill', case when app_row.id is null then null else jsonb_build_object(
      'name', trim(coalesce(app_row.form->>'نام و نام خانوادگی', '')),
      'nationalId', raw_nat,
      'systemId', trim(coalesce(app_row.form->>'شماره نظام روانشناسی', '')),
      'licenseId', trim(coalesce(app_row.form->>'شماره پروانه', '')),
      'phone', trim(coalesce(nullif(app_row.form->>'شماره موبایل', ''), nullif(app_row.form->>'واتساپ', ''), '')),
      'email', coalesce(nullif(trim(app_row.form->>'ایمیل'), ''), inv_email),
      'sheba', raw_sheba
    ) end,
    'draft', coalesce(draft_fields, '{}'::jsonb)
  );
end
$function$;

create or replace function public.partner_fix_v2(ticket uuid, changes jsonb DEFAULT NULL::jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  a contract_private.applications;
  k text;
  v text;
  fid uuid;
begin
  select * into strict a from contract_private.applications
  where fix = ticket and phase = 'correction' and deadline > now()
  for update;
  if changes is null then
    return jsonb_build_object('fields', a.wanted, 'note', a.instructions);
  end if;
  if jsonb_typeof(changes) <> 'object' or not (changes ?& a.wanted) or changes - a.wanted <> '{}'::jsonb then
    raise exception 'fields';
  end if;
  foreach k in array a.wanted loop
    v := trim(changes->>k);
    if jsonb_typeof(changes->k) <> 'string' or coalesce(v, '') = '' then
      raise exception 'value';
    end if;
    if k in ('تصویر کارت ملی', 'آپلود پروانه فعالیت', 'آپلود رزومه', 'تصویر امضای قرارداد') then
      if length(v) > 4200000 or v !~ '^data:(application/pdf;base64,JVBER|image/png;base64,iVBOR|image/jpeg;base64,/9j/)' then
        raise exception 'file';
      end if;
      insert into contract_private.files(owner_id, content) values (a.id, v) returning id into fid;
      v := 'private:' || fid;
    elsif length(v) > 4000 or v like 'private:%' then
      raise exception 'invalid';
    end if;
    if k = 'ایمیل' then
      v := lower(trim(v));
      if length(v) > 254
         or v !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+[.][a-z]{2,}$'
         or lower(trim(a.form->>'ایمیل')) = v
         or exists(select from contract_private.trail t where t.candidate = a.id and lower(trim(t.dest)) = v and t.status in ('bounced', 'suppressed', 'complained'))
         or exists(select from contract_private.applications b where b.id <> a.id and lower(trim(b.form->>'ایمیل')) = v)
         or exists(select from public.contracts c where lower(trim(c.email)) = v) then
        raise exception 'email';
      end if;
    end if;
    a.form := jsonb_set(a.form, array[k], to_jsonb(v));
  end loop;
  update contract_private.applications
  set form = a.form, revision = revision + 1, phase = 'revised', fix = null, deadline = null, wanted = null, instructions = null
  where id = a.id;
  insert into contract_private.trail(candidate, kind, fields) values (a.id, 'revised', a.wanted);
  return '{"ok":true}'::jsonb;
end
$function$;
