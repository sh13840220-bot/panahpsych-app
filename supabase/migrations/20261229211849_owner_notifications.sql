begin;
-- Separate from the guest/therapist subscription RPCs, which accept anonymous clients.
create table therapist_private.owner_devices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check(length(endpoint) between 25 and 2000 and
    endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/[A-Za-z0-9_~./:?=&%-]+$'),
  p256dh text not null check(p256dh ~ '^[A-Za-z0-9_-]{87}=?$'),
  auth_key text not null check(auth_key ~ '^[A-Za-z0-9_-]{22}={0,2}$'),
  last_accepted timestamptz
);
create table therapist_private.owner_events (
  id uuid primary key default gen_random_uuid(),
  topic text not null check(topic in ('applications','contracts','tickets','articles','test')),
  created_at timestamptz not null default now()
);
create index owner_events_latest on therapist_private.owner_events(created_at desc);
create table therapist_private.owner_deliveries (
  id uuid primary key default gen_random_uuid(),
  device uuid not null references therapist_private.owner_devices on delete cascade,
  event_id uuid not null references therapist_private.owner_events on delete cascade,
  due timestamptz not null default now(),
  attempts int not null default 0,
  lease uuid,
  unique(device,event_id)
);
create index owner_deliveries_due on therapist_private.owner_deliveries(due);
alter table therapist_private.owner_devices enable row level security;
alter table therapist_private.owner_events enable row level security;
alter table therapist_private.owner_deliveries enable row level security;
revoke all on therapist_private.owner_devices,therapist_private.owner_events,therapist_private.owner_deliveries
  from public,anon,authenticated;

create function therapist_private.notify_owner() returns trigger
language plpgsql security definer set search_path='' as $$
declare eid uuid;
begin
  insert into therapist_private.owner_events(topic) values(tg_argv[0]) returning id into eid;
  insert into therapist_private.owner_deliveries(device,event_id)
    select id,eid from therapist_private.owner_devices;
  return new;
end $$;
revoke all on function therapist_private.notify_owner() from public,anon,authenticated;
create trigger notify_owner_application after insert on contract_private.applications
  for each row execute function therapist_private.notify_owner('applications');
create trigger notify_owner_contract after insert on public.contracts
  for each row execute function therapist_private.notify_owner('contracts');
-- The first user message is created in the same transaction as the ticket.
create trigger notify_owner_message after insert on therapist_private.support_ticket_messages
  for each row when (new.sender_role='user') execute function therapist_private.notify_owner('tickets');
create trigger notify_owner_article after insert on therapist_private.articles
  for each row when (new.status='submitted') execute function therapist_private.notify_owner('articles');
create trigger notify_owner_submission after update of status on therapist_private.articles
  for each row when (new.status='submitted' and old.status not in ('submitted','in_review'))
  execute function therapist_private.notify_owner('articles');

create function public.panah_owner_device(p_action text, p_endpoint text default '',
  p_p256dh text default '', p_auth text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid := therapist_private.actor(true); did uuid; eid uuid;
begin
  if p_action='enable' then
    insert into therapist_private.owner_devices as d(owner_id,endpoint,p256dh,auth_key)
      values(who,p_endpoint,p_p256dh,p_auth)
      on conflict(endpoint) do update set p256dh=excluded.p256dh,auth_key=excluded.auth_key
        where d.owner_id=who returning id into strict did;
  elsif p_action='disable' then
    delete from therapist_private.owner_devices where owner_id=who and endpoint=p_endpoint;
  elsif p_action='revoke_all' then
    delete from therapist_private.owner_devices where owner_id=who;
  elsif p_action='test' then
    select id into strict did from therapist_private.owner_devices where owner_id=who and endpoint=p_endpoint;
    insert into therapist_private.owner_events(topic) values('test') returning id into eid;
    insert into therapist_private.owner_deliveries(device,event_id) values(did,eid);
  elsif p_action is distinct from 'status' then raise exception 'invalid_action';
  end if;
  return jsonb_build_object(
    'publicKey',(select decrypted_secret from vault.decrypted_secrets where name='owner_push_public'),
    'count',(select count(*) from therapist_private.owner_devices where owner_id=who),
    'enabled',exists(select from therapist_private.owner_devices where owner_id=who and endpoint=p_endpoint),
    'accepted',(select last_accepted from therapist_private.owner_devices where owner_id=who and endpoint=p_endpoint),
    'pending',(select count(*) from therapist_private.owner_deliveries l join therapist_private.owner_devices d
      on d.id=l.device where d.endpoint=p_endpoint and d.owner_id=who),
    'events',(select coalesce(jsonb_agg(t),'[]') from (
      select topic,created_at from therapist_private.owner_events where topic<>'test'
        order by created_at desc limit 15) t));
end $$;
revoke all on function public.panah_owner_device(text,text,text,text) from public,anon,service_role;
grant execute on function public.panah_owner_device(text,text,text,text) to authenticated;

-- This RPC is exclusively for the sender. Initialize the signing pair once in Vault,
-- even if scheduled invocations overlap. No signing material is stored in migrations.
create function public.panah_owner_runtime(p_token text, p_public text default null, p_private text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare pub text; priv text;
begin
  if length(coalesce(p_token,''))<>64 or not exists(
    select from vault.decrypted_secrets where name='owner_push_cron_secret' and decrypted_secret=p_token
  ) then return null; end if;
  perform pg_advisory_xact_lock(hashtextextended('owner_push_vapid',1));
  select decrypted_secret into pub from vault.decrypted_secrets where name='owner_push_public';
  select decrypted_secret into priv from vault.decrypted_secrets where name='owner_push_private';
  if pub is null and priv is null and p_public ~ '^[A-Za-z0-9_-]{87}$' and p_private ~ '^[A-Za-z0-9_-]{43}$' then
    perform vault.create_secret(p_public,'owner_push_public');
    perform vault.create_secret(p_private,'owner_push_private');
    pub:=p_public;
    priv:=p_private;
  end if;
  if (pub is null)<>(priv is null) then raise exception 'incomplete_push_configuration'; end if;
  return jsonb_build_object('publicKey',pub,'privateKey',priv);
end $$;
revoke all on function public.panah_owner_runtime(text,text,text) from public,anon,authenticated;
grant execute on function public.panah_owner_runtime(text,text,text) to service_role;

-- Lease per device. A crash or timeout leaves each job eligible for a later retry.
create function public.panah_owner_claim() returns jsonb
language plpgsql security definer set search_path='' as $$
declare jobs jsonb;
begin
  delete from therapist_private.owner_events where created_at<now()-interval '30 days';
  delete from therapist_private.owner_devices d where not (
    therapist_private.is_owner(d.owner_id) and exists(select from public.psychologists p
      where p.id=d.owner_id and p.status='active' and not p.must_change_password));
  delete from therapist_private.owner_deliveries l using therapist_private.owner_events e
    where l.event_id=e.id and (e.created_at<now()-interval '24 hours' or (l.attempts>=6 and l.due<=now()));
  with next_jobs as (
    select id from therapist_private.owner_deliveries where due<=now() and attempts<6
      order by due,id limit 20 for update skip locked
  ), leased as (
    update therapist_private.owner_deliveries l set due=now()+interval '3 minutes',
      attempts=attempts+1,lease=gen_random_uuid()
    from next_jobs n where l.id=n.id returning l.*
  )
  select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'lease',l.lease,'event',e.id,'topic',e.topic,
    'endpoint',d.endpoint,'keys',jsonb_build_object('auth',d.auth_key,'p256dh',d.p256dh))),'[]')
    into jobs from leased l join therapist_private.owner_devices d on d.id=l.device
    join therapist_private.owner_events e on e.id=l.event_id;
  return jobs;
end $$;

create function public.panah_owner_ack(p_id uuid,p_lease uuid,p_status int)
returns void language plpgsql security definer set search_path='' as $$
declare did uuid;
begin
  select device into did from therapist_private.owner_deliveries where id=p_id and lease=p_lease for update;
  if not found then return; end if;
  if p_status in (404,410) then
    delete from therapist_private.owner_devices where id=did;
  elsif p_status between 200 and 299 then
    update therapist_private.owner_devices set last_accepted=now() where id=did;
    delete from therapist_private.owner_deliveries where id=p_id;
  else
    update therapist_private.owner_deliveries set due=now()+interval '1 minute'*power(2,attempts-1),
      lease=null where id=p_id;
  end if;
end $$;
revoke all on function public.panah_owner_claim(),public.panah_owner_ack(uuid,uuid,int)
  from public,anon,authenticated;
grant execute on function public.panah_owner_claim(),public.panah_owner_ack(uuid,uuid,int) to service_role;
commit;
