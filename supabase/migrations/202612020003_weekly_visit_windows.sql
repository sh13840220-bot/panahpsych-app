create extension if not exists btree_gist with schema extensions;
set local search_path = public, extensions, pg_catalog;

create table public.visit_offices (
  id uuid primary key default gen_random_uuid(),
  psychologist_id uuid not null default auth.uid() references public.psychologists(id),
  name text not null check (length(trim(name)) between 1 and 80),
  address text not null check (length(trim(address)) between 1 and 250),
  unique (psychologist_id, name, address),
  unique (psychologist_id, id)
);
alter table public.visit_offices enable row level security;
revoke all on public.visit_offices from public, anon, authenticated;
grant select, insert(name,address) on public.visit_offices to authenticated;
create policy own_offices on public.visit_offices for all to authenticated
using (psychologist_id=(select auth.uid()) and exists(select from public.psychologists p where p.id=(select auth.uid()) and p.status='active'))
with check (psychologist_id=(select auth.uid()) and exists(select from public.psychologists p where p.id=(select auth.uid()) and p.status='active'));

alter table public.appointment_slots
  drop constraint appointment_slots_kind_check,
  drop constraint appointment_slots_starts_at_check,
  add column duration_minutes smallint not null default 60 check (duration_minutes in (45,60)),
  add column break_minutes smallint not null default 0 check (break_minutes in (0,15,20)),
  add column office_id uuid,
  add foreign key (psychologist_id,office_id) references public.visit_offices(psychologist_id,id),
  add check (kind in ('online','in_person','phone')),
  add check (kind='in_person' or office_id is null),
  add constraint no_overlapping_visits exclude using gist (
    psychologist_id with =,
    tsrange(starts_at at time zone 'UTC', (starts_at at time zone 'UTC') +
      make_interval(mins => duration_minutes + break_minutes), '[)') with &&
  );
-- Zero recovery time and unassigned offices are retained for existing bookings.
grant insert(duration_minutes,break_minutes,office_id) on public.appointment_slots to authenticated;

create function public.available_visits()
returns table(id uuid, therapist text, starts_at timestamptz, kind text, duration_minutes smallint, office_name text, office_address text)
language sql stable security definer set search_path='' as $$
 select s.id,p.full_name,s.starts_at,s.kind,s.duration_minutes,o.name,o.address
 from public.appointment_slots s join public.psychologists p on p.id=s.psychologist_id
 left join public.visit_offices o on o.id=s.office_id
 where p.status='active' and s.is_open and s.client_id is null and s.starts_at>now() order by s.starts_at
$$;
revoke all on function public.available_visits() from public, anon;
grant execute on function public.available_visits() to authenticated;

create function public.edit_visit(slot_id uuid, new_start timestamptz, new_kind text, new_office uuid, minutes integer, pause integer)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if new_start <= now() or minutes not in (45,60) or pause not in (15,20)
    or (new_kind='in_person') <> (new_office is not null) then return false; end if;
 update public.appointment_slots set starts_at=new_start,kind=new_kind,office_id=new_office,duration_minutes=minutes,break_minutes=pause
 where id=slot_id and psychologist_id=auth.uid() and client_id is null and starts_at>now()
 and exists(select from public.psychologists where id=auth.uid() and status='active');
 return found;
end $$;
revoke all on function public.edit_visit(uuid,timestamptz,text,uuid,integer,integer) from public,anon;
grant execute on function public.edit_visit(uuid,timestamptz,text,uuid,integer,integer) to authenticated;
