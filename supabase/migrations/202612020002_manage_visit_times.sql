alter table public.appointment_slots add column is_open boolean not null default true;

create or replace function public.available_appointments() returns table(id uuid, therapist text, starts_at timestamptz, kind text)
language sql stable security definer set search_path='' as $$
 select s.id,p.full_name,s.starts_at,s.kind from public.appointment_slots s join public.psychologists p on p.id=s.psychologist_id where p.status='active' and s.client_id is null and s.is_open and s.starts_at>now() order by s.starts_at
$$;
create or replace function public.reserve_appointment(slot_id uuid, display_name text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or nullif(trim(display_name),'') is null or length(display_name)>100 then return false; end if;
 update public.appointment_slots s set client_id=auth.uid(),client_name=trim(display_name)
 where s.id=slot_id and s.client_id is null and s.is_open and s.starts_at>now() and s.psychologist_id<>auth.uid() and exists(select from public.psychologists p where p.id=s.psychologist_id and p.status='active');
 return found;
end $$;

-- Keep scheduling changes atomic with client reservations.
create function public.manage_visit_time(slot_id uuid, operation text,
 new_start timestamptz default null, new_kind text default null, new_open boolean default null)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not exists (select from public.psychologists where id=auth.uid() and status='active') then return false; end if;
 if operation='remove' then
   delete from public.appointment_slots where id=slot_id and psychologist_id=auth.uid()
     and client_id is null and starts_at>now();
 elsif operation='toggle' and new_open is not null then
   update public.appointment_slots set is_open=new_open where id=slot_id and psychologist_id=auth.uid()
     and client_id is null and starts_at>now();
 elsif operation='edit' and new_start>now() and new_kind in ('online','in_person') then
   update public.appointment_slots set starts_at=new_start, kind=new_kind where id=slot_id and psychologist_id=auth.uid()
     and client_id is null and starts_at>now();
 else return false;
 end if;
 return found;
end $$;
revoke all on function public.manage_visit_time(uuid,text,timestamptz,text,boolean) from public,anon;
grant execute on function public.manage_visit_time(uuid,text,timestamptz,text,boolean) to authenticated;
