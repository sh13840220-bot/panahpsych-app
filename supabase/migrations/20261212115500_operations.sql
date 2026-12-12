create table therapist_private.booking_pauses (
 user_id uuid primary key references auth.users(id) on delete cascade
);
alter table therapist_private.booking_pauses enable row level security;
revoke all on therapist_private.booking_pauses from public,anon,authenticated;
create function therapist_private.check_booking_pause() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from therapist_private.booking_pauses where user_id=new.client_id) then raise exception 'booking_paused'; end if;
 return new;
end $$;
create trigger check_booking_pause before insert on public.booking_payments for each row execute function therapist_private.check_booking_pause();

create table therapist_private.ops_log (
 id uuid primary key default gen_random_uuid(), actor_id uuid not null, event text not null,
 target text not null, note text not null, created_at timestamptz default now()
);
create table therapist_private.site_controls (
 key text primary key, value text not null default '', changed_at timestamptz default now()
);
insert into therapist_private.site_controls(key) values ('title'),('intro'),('banner'),('articleTitle'),('articleBody');
insert into therapist_private.site_controls(key,value) select k,'on' from unnest(array[
 'blu','zibal','digipay','collaboration','articles-soon','assessments','gad-7','rosenberg','bdi-ii','mbti','neo-ffi','neo','cfi','bar-on','bai','scl-90','dass-21']) k;
alter table therapist_private.ops_log enable row level security;
alter table therapist_private.site_controls enable row level security;
revoke all on therapist_private.ops_log,therapist_private.site_controls from public,anon,authenticated;

create function public.panah_display() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_object_agg(key,value) from therapist_private.site_controls
 where key not in ('articleTitle','articleBody') or exists
 (select from therapist_private.site_controls where key='articles-soon' and value='on')
$$;
revoke all on function public.panah_display() from public;
grant execute on function public.panah_display() to anon,authenticated;

create view therapist_private.ops_rows as
select 'payments' section,b.id::text id,b.created_at stamp,b.client_name title,b.therapist detail,
 case when b.status='waiting' and b.expires_at<=now() then 'expired' else b.status end state,
 b.fee_toman::bigint amount,b.tracking_code ref, b.starts_at visit
from public.booking_payments b
union all
select 'gateways',b.id::text,z.created_at,b.client_name,'زیبال',coalesce(z.outcome,'unverified'),z.amount/10,z.track,b.starts_at
from public.zibal_attempts z join public.booking_payments b on b.id=z.payment_id
union all
select 'gateways',d.provider_id::text,b.created_at,b.client_name,'دیجی‌پی',
 case when d.verified_at is null then 'unverified' when b.status='confirmed' and b.tracking_code=d.tracking then 'confirmed' else 'manual' end,
 d.amount/10,d.tracking::text,b.starts_at
from public.digipay_attempts d join public.booking_payments b on b.id=d.payment_id
union all
select 'clients',p.id::text,p.created_at,coalesce(nullif(p.full_name,''),'بدون نام'),p.email,
 case when exists(select from therapist_private.booking_pauses where user_id=p.id) then 'paused' when x.n>0 then 'booked' else 'registered' end,x.total,x.n::text,x.last_visit
from public.profiles p cross join lateral (select count(*) n,sum(fee_toman) total,max(starts_at) last_visit from public.booking_payments where client_id=p.id and status='confirmed') x
where not exists(select from public.psychologists where id=p.id) and not exists(select from public.admin_users where user_id=p.id)
union all
select 'team',p.id::text,p.created_at,p.full_name,p.specialty,p.status,null,
 case when p.must_change_password then 'تعیین رمز' when d.completed_at is null then 'پروفایل ناقص' else 'پروفایل کامل' end,null
from public.psychologists p left join therapist_private.details d on d.owner_id=p.id
union all
select 'visits',s.id::text,s.starts_at,p.full_name,concat_ws(' · ',s.kind,s.duration_minutes,s.client_name),
 case when s.client_id is not null then 'booked' when exists(select from public.booking_payments b where b.slot_id=s.id and (b.status='review' or (b.status='waiting' and b.expires_at>now()))) then 'held'
 when s.starts_at<=now() then 'expired' when s.is_open then 'open' else 'closed' end,
 null,o.name,null
from public.appointment_slots s join public.psychologists p on s.psychologist_id=p.id left join public.visit_offices o on o.id=s.office_id
union all
select 'rates',concat_ws('/',p.id,r.kind,r.duration_minutes),null,p.full_name,r.kind,p.status,r.fee_toman,r.duration_minutes::text,null
from public.visit_rates r join public.psychologists p on p.id=r.psychologist_id
union all
select 'offices',o.id::text,null,p.full_name,o.name,p.status,null,concat_ws('، ',o.city,o.address),null
from public.visit_offices o join public.psychologists p on p.id=o.psychologist_id
union all
select 'contracts',id::text,created_at,full_name,null,case when is_approved then 'approved' else 'pending' end,null,null,null from public.contracts
union all
select 'log',id::text,created_at,event,note,'logged',null,target,null from therapist_private.ops_log;
revoke all on therapist_private.ops_rows from public,anon,authenticated;

create function public.panah_ops(area text,term text default '',filter_state text default '',page_no integer default 0,
 since_date date default null,until_date date default null)
returns jsonb language plpgsql security definer stable set search_path='' as $$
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
 'review',(select count(*) from public.booking_payments where status in ('review','late')),
 'bank',(select count(*) from therapist_private.requests where status='pending'),
 'manual',(select count(*) from therapist_private.ops_rows where section='gateways' and state='manual'),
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
end $$;

create function public.panah_manage(op text,item text,expected text,new_value text,reason text)
returns void language plpgsql security definer set search_path='' as $$
declare who uuid:=therapist_private.actor(true);
begin
 if coalesce(length(trim(reason)),0)<3 or length(reason)>400 or new_value is null then raise exception 'reason'; end if;
 if op='payment' and expected='review' and new_value in ('confirmed','rejected') then
   update public.booking_payments set status=new_value where id=item::uuid and status='review' and tracking_code is not null;
 elsif op='clients' and expected in ('registered','booked') and new_value='paused' then
   insert into therapist_private.booking_pauses(user_id) select id from public.profiles p where id=item::uuid
   and not exists(select from public.psychologists where id=p.id) and not exists(select from public.admin_users where user_id=p.id)
   on conflict do nothing;
 elsif op='clients' and expected='paused' and new_value='resume' then
   delete from therapist_private.booking_pauses where user_id=item::uuid;
 elsif op='team' and new_value in ('active','inactive') and expected<>new_value then
   update public.psychologists set status=new_value where id=item::uuid and status=expected
   and not exists(select from public.admin_users where user_id=item::uuid)
   and (new_value='active' or not exists(select from public.appointment_slots s where s.psychologist_id=item::uuid and s.starts_at>now() and
   (s.client_id is not null or exists(select from public.booking_payments b where b.slot_id=s.id and (b.status='review' or (b.status='waiting' and b.expires_at>now()))))));
 elsif op='visits' and expected in ('open','closed') and new_value in ('open','closed') then
   update public.appointment_slots set is_open=(new_value='open') where id=item::uuid and starts_at>now() and client_id is null and is_open=(expected='open');
 elsif op='contracts' and expected='pending' and new_value='approved' then
   update public.contracts set is_approved=true where id=item::uuid and is_approved is not true;
 elsif op='site' then
   update therapist_private.site_controls set value=new_value,changed_at=now() where key=item and value=expected and
   case when key='articleBody' then length(new_value)<=10000 when key in ('intro','banner','title','articleTitle') then length(new_value)<=500 else new_value in ('on','off') end;
 else raise exception 'invalid'; end if;
 if not found then raise exception 'conflict'; end if;
 insert into therapist_private.ops_log(actor_id,event,target,note) values(who,op||'/'||case when op='site' then 'edit' else new_value end,item,trim(reason));
end $$;
revoke all on function public.panah_ops(text,text,text,integer,date,date),public.panah_manage(text,text,text,text,text) from public,anon;
grant execute on function public.panah_ops(text,text,text,integer,date,date),public.panah_manage(text,text,text,text,text) to authenticated;
