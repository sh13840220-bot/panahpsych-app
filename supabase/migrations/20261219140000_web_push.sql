-- Web Push subscriptions table & RPCs
create table therapist_private.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text unique not null check (length(endpoint) between 20 and 2000),
  p256dh text not null check (length(p256dh) between 10 and 500),
  auth text not null check (length(auth) between 10 and 200),
  audience text not null default 'guest' check (audience in ('client', 'therapist', 'guest')),
  user_id uuid null references auth.users(id) on delete set null,
  user_agent text null check (user_agent is null or length(user_agent) <= 400),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_push_subscriptions_audience on therapist_private.push_subscriptions (audience);
create index idx_push_subscriptions_user on therapist_private.push_subscriptions (user_id) where user_id is not null;

alter table therapist_private.push_subscriptions enable row level security;
revoke all on therapist_private.push_subscriptions from public, anon, authenticated;

-- Save or update a browser push subscription (allowed for guests, clients, and therapists)
create or replace function public.save_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_audience text default 'guest',
  p_user_agent text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_aud text := case
    when p_audience in ('client', 'therapist', 'guest') then p_audience
    else 'guest'
  end;
  v_id uuid;
begin
  if v_uid is not null and v_aud = 'guest' then
    v_aud := 'client';
  end if;

  insert into therapist_private.push_subscriptions (
    endpoint, p256dh, auth, audience, user_id, user_agent, updated_at
  )
  values (
    trim(p_endpoint),
    trim(p_p256dh),
    trim(p_auth),
    v_aud,
    v_uid,
    nullif(left(trim(coalesce(p_user_agent, '')), 400), ''),
    now()
  )
  on conflict (endpoint) do update set
    p256dh = excluded.p256dh,
    auth = excluded.auth,
    audience = excluded.audience,
    user_id = coalesce(excluded.user_id, therapist_private.push_subscriptions.user_id),
    user_agent = excluded.user_agent,
    updated_at = now()
  returning id into v_id;

  return v_id;
end $$;

create or replace function public.remove_push_subscription(p_endpoint text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from therapist_private.push_subscriptions
  where endpoint = trim(coalesce(p_endpoint, ''));
end $$;

-- Admin-only push subscriber counts
create or replace function public.panah_push_stats()
returns jsonb
language plpgsql
security definer
stable
set search_path = ''
as $$
begin
  perform therapist_private.actor(true);
  return jsonb_build_object(
    'total', (select count(*) from therapist_private.push_subscriptions),
    'client', (select count(*) from therapist_private.push_subscriptions where audience = 'client'),
    'therapist', (select count(*) from therapist_private.push_subscriptions where audience = 'therapist'),
    'guest', (select count(*) from therapist_private.push_subscriptions where audience = 'guest')
  );
end $$;

revoke all on function
  public.save_push_subscription(text, text, text, text, text),
  public.remove_push_subscription(text),
  public.panah_push_stats()
from public;

grant execute on function
  public.save_push_subscription(text, text, text, text, text),
  public.remove_push_subscription(text)
to anon, authenticated;

grant execute on function public.panah_push_stats() to authenticated;
