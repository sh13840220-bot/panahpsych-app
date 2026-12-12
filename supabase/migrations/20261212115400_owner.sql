-- Pin the existing, verified sole administrator by immutable account ID.
create table therapist_private.owner_identity(
 singleton boolean primary key default true check(singleton),
 user_id uuid unique not null references auth.users(id)
);
revoke all on therapist_private.owner_identity from public,anon,authenticated;
alter table therapist_private.owner_identity enable row level security;
do $$
declare owner_id uuid;
begin
 select a.user_id into strict owner_id from public.admin_users a join auth.users u on a.user_id=u.id
 where u.email_confirmed_at is not null and (select count(*) from public.admin_users)=1;
 insert into therapist_private.owner_identity(user_id) values(owner_id);
end $$;
create or replace function therapist_private.actor(manager boolean default false) returns uuid
language plpgsql stable set search_path='' as $$
declare who uuid:=auth.uid();
begin
 if not exists(select from public.psychologists where id=who and status='active' and not must_change_password)
 or (manager and not exists(select from public.admin_users a join therapist_private.owner_identity o using(user_id)
   join auth.users u on u.id=a.user_id where a.user_id=who and u.email_confirmed_at is not null))
 then raise insufficient_privilege; end if;
 return who;
end $$;
create function public.panah_owner() returns boolean language plpgsql security definer stable set search_path='' as $$
begin
 perform therapist_private.actor(true);
 return true;
exception when insufficient_privilege then return false;
end $$;
revoke all on function public.panah_owner() from public,anon;
grant execute on function public.panah_owner() to authenticated;
