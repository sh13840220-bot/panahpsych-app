create table public.appointment_slots (
 id uuid primary key default gen_random_uuid(),
 psychologist_id uuid not null default auth.uid() references public.psychologists(id),
 starts_at timestamptz not null,
 kind text not null check (kind in ('online','in_person')),
 client_id uuid references auth.users(id),
 client_name text,
 status text not null default 'confirmed' check(status in ('confirmed','pending','completed','canceled')),
 clinical_notes text,
 unique(psychologist_id, starts_at),
 check (extract(minute from starts_at at time zone 'Asia/Tehran')=0 and extract(second from starts_at)=0)
);
alter table public.appointment_slots enable row level security;
revoke all on public.appointment_slots from public, anon, authenticated;
grant select, insert(starts_at,kind), update(status,clinical_notes) on public.appointment_slots to authenticated;
create policy manage_own_schedule on public.appointment_slots for all to authenticated
using (psychologist_id=(select auth.uid()) and exists(select from public.psychologists p where p.id=(select auth.uid()) and p.status='active'))
with check (psychologist_id=(select auth.uid()) and exists(select from public.psychologists p where p.id=(select auth.uid()) and p.status='active'));
create function public.available_appointments() returns table(id uuid, therapist text, starts_at timestamptz, kind text)
language sql stable security definer set search_path='' as $$
 select s.id,p.full_name,s.starts_at,s.kind from public.appointment_slots s join public.psychologists p on p.id=s.psychologist_id where p.status='active' and s.client_id is null and s.starts_at>now() order by s.starts_at
$$;
create function public.reserve_appointment(slot_id uuid, display_name text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or nullif(trim(display_name),'') is null or length(display_name)>100 then return false; end if;
 update public.appointment_slots s set client_id=auth.uid(),client_name=trim(display_name)
 where s.id=slot_id and s.client_id is null and s.starts_at>now() and s.psychologist_id<>auth.uid() and exists(select from public.psychologists p where p.id=s.psychologist_id and p.status='active');
 return found;
end $$;
revoke all on function public.available_appointments(), public.reserve_appointment(uuid,text) from public,anon,authenticated;
grant execute on function public.available_appointments() to anon,authenticated;
grant execute on function public.reserve_appointment(uuid,text) to authenticated;