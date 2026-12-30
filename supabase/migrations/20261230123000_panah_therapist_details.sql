-- Owner-only RPC returning complete details for a single therapist (account, profile,
-- latest contract, rates, offices, and visit counts) for the admin panel.

create or replace function public.panah_therapist_details(p_psychologist_id uuid)
 returns jsonb
 language plpgsql
 stable
 security definer
 set search_path to ''
as $function$
declare
  p public.psychologists;
  d therapist_private.details;
  u_email text;
  c public.contracts;
  v_rates jsonb;
  v_offices jsonb;
  v_stats jsonb;
begin
  perform therapist_private.actor(true);

  select * into strict p from public.psychologists where id = p_psychologist_id;
  select * into d from therapist_private.details where owner_id = p_psychologist_id;
  select u.email into u_email from auth.users u where u.id = p_psychologist_id;

  if u_email is not null and trim(u_email) <> '' then
    select * into c
    from public.contracts ct
    where lower(trim(ct.email)) = lower(trim(u_email))
    order by ct.is_approved desc nulls last, ct.created_at desc
    limit 1;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'kind', r.kind,
    'duration_minutes', r.duration_minutes,
    'fee_toman', r.fee_toman
  ) order by r.kind, r.duration_minutes), '[]'::jsonb)
  into v_rates
  from public.visit_rates r
  where r.psychologist_id = p_psychologist_id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', o.id,
    'name', o.name,
    'country', o.country,
    'province', o.province,
    'city', o.city,
    'address', o.address
  ) order by o.name), '[]'::jsonb)
  into v_offices
  from public.visit_offices o
  where o.psychologist_id = p_psychologist_id;

  select jsonb_build_object(
    'booked', count(*) filter (where s.client_id is not null),
    'open', count(*) filter (where s.client_id is null and s.is_open and s.starts_at > now()),
    'total', count(*)
  )
  into v_stats
  from public.appointment_slots s
  where s.psychologist_id = p_psychologist_id;

  return jsonb_build_object(
    'id', p.id,
    'full_name', p.full_name,
    'username', p.username,
    'email', u_email,
    'phone', p.phone,
    'specialty', p.specialty,
    'status', p.status,
    'must_change_password', p.must_change_password,
    'created_at', p.created_at,
    'updated_at', p.updated_at,
    'profile', case when d.owner_id is null then null else jsonb_build_object(
      'degree', d.degree,
      'license', d.license,
      'experience', d.experience,
      'specialty', d.specialty,
      'services', d.services,
      'phone', d.phone,
      'address', d.address,
      'birth', d.birth,
      'iban', d.iban,
      'completed_at', d.completed_at
    ) end,
    'contract', case when c.id is null then null else jsonb_build_object(
      'id', c.id,
      'father_name', c.father_name,
      'national_id', c.national_id,
      'medical_id', c.medical_id,
      'license_id', c.license_id,
      'phone', c.phone,
      'sheba', c.sheba,
      'address', c.address,
      'is_approved', coalesce(c.is_approved, false),
      'created_at', c.created_at
    ) end,
    'rates', v_rates,
    'offices', v_offices,
    'visits', v_stats
  );
end
$function$;

revoke all on function public.panah_therapist_details(uuid) from public, anon;
grant execute on function public.panah_therapist_details(uuid) to authenticated;
