begin;

-- Source payments stay authoritative. Manual records never write to a checkout or settlement.
create table therapist_private.cash_entries (
  id uuid primary key,
  day date not null,
  flow text not null check(flow in ('in','out')),
  rial bigint not null check(rial between 1 and 999999999999999),
  category text not null check(length(category) between 2 and 60),
  account text not null check(length(account) between 2 and 60),
  reference text not null check(length(reference)<=90),
  memo text not null check(length(memo) between 2 and 200),
  recorded_by uuid not null,
  recorded_at timestamptz not null default now(),
  void_reason text check(length(void_reason) between 3 and 160),
  voided_at timestamptz,
  voided_by uuid
);
create unique index cash_manual_ref on therapist_private.cash_entries(account,flow,reference)
  where voided_at is null and reference<>'';
alter table therapist_private.cash_entries enable row level security;
revoke all on therapist_private.cash_entries from public, anon, authenticated;

create function public.panah_cash_record(p_id uuid, p_day date, p_flow text, p_rial bigint,
  p_category text, p_account text, p_reference text, p_memo text)
returns uuid language plpgsql security definer set search_path='' as $$
declare who uuid := therapist_private.actor(true);
begin
  if p_day > (now() at time zone 'Asia/Tehran')::date or p_day < date '1921-03-21' then
    raise exception 'invalid_day';
  end if;
  insert into therapist_private.cash_entries(id,day,flow,rial,category,account,reference,memo,recorded_by)
    values(p_id,p_day,p_flow,p_rial,btrim(p_category),btrim(p_account),btrim(p_reference),btrim(p_memo),who)
    on conflict(id) do nothing;
  if found then
    insert into therapist_private.ops_log(actor_id,event,target,note)
      values(who,'cash/record',p_id::text,'ثبت سند مالی');
  elsif not exists(select from therapist_private.cash_entries c where c.id=p_id and c.voided_at is null
    and (c.day,c.flow,c.rial,c.category,c.account,c.reference,c.memo,c.recorded_by)=
        (p_day,p_flow,p_rial,btrim(p_category),btrim(p_account),btrim(p_reference),btrim(p_memo),who)) then
    raise exception 'changed';
  end if;
  return p_id;
end $$;

create function public.panah_cash_void(p_id uuid, p_reason text)
returns void language plpgsql security definer set search_path='' as $$
declare who uuid := therapist_private.actor(true);
begin
  if nullif(btrim(p_reason),'') is null then raise exception 'reason_required'; end if;
  update therapist_private.cash_entries set voided_at=now(),voided_by=who,void_reason=btrim(p_reason)
    where id=p_id and voided_at is null;
  if not found then raise exception 'changed'; end if;
  insert into therapist_private.ops_log(actor_id,event,target,note)
    values(who,'cash/void',p_id::text,'ابطال سند مالی');
end $$;

create view therapist_private.owner_cash with (security_invoker=true) as
select 'manual:'||id id, day, flow, rial, category, account, reference, memo,
  'manual' source, case when voided_at is null then 'posted' else 'void' end status,
  false estimated, void_reason
from therapist_private.cash_entries
union all
-- A booking may have several gateway attempts. Count the confirmed order just once.
select 'booking:'||b.id,
  (coalesce(z.verified_at,d.verified_at,l.stamp,b.created_at) at time zone 'Asia/Tehran')::date,
  'in', b.fee_toman::bigint*10,'نوبت',
  case when z.verified_at is not null then 'زیبال' when d.verified_at is not null then 'دیجی‌پی'
       else 'واریز تأییدشده' end, coalesce(b.tracking_code,''),'','booking','posted',
  coalesce(z.verified_at,d.verified_at,l.stamp) is null,null
from public.booking_payments b
left join public.zibal_attempts z on z.payment_id=b.id and z.outcome='confirmed'
  and b.tracking_code='zibal-'||z.track and z.amount=b.fee_toman::bigint*10
left join lateral (select max(a.verified_at) verified_at from public.digipay_attempts a
  where a.payment_id=b.id and a.tracking=b.tracking_code and a.amount=b.fee_toman::bigint*10) d on true
left join lateral (select max(created_at) stamp from therapist_private.ops_log
  where event='payment/confirmed' and target=b.id::text) l on true
where b.status='confirmed'
union all
select 'zibal:'||payment_id,(verified_at at time zone 'Asia/Tehran')::date,'in',amount,
  'نوبت','زیبال',coalesce(track,''),'تطبیق با پذیرنده','booking','review',false,null
from public.zibal_attempts where outcome='manual' and verified_at is not null
union all
select 'digipay:'||d.provider_id,(d.verified_at at time zone 'Asia/Tehran')::date,'in',d.amount,
  'نوبت','دیجی‌پی',coalesce(d.tracking::text,''),'تطبیق با پذیرنده','booking','review',false,null
from public.digipay_attempts d join public.booking_payments b on b.id=d.payment_id
where d.verified_at is not null and (b.status<>'confirmed' or b.tracking_code is distinct from d.tracking
  or d.amount<>b.fee_toman::bigint*10)
union all
select 'survey:'||s.payment_id,(s.verified_at at time zone 'Asia/Tehran')::date,'in',s.amount,
  'انتشار پژوهش','زیبال',coalesce(s.track,''),'','survey','posted',false,null
from public.survey_attempts s where s.outcome='confirmed' and s.verified_at is not null
union all
select 'order:'||o.id,(o.confirmed_at at time zone 'Asia/Tehran')::date,'in',o.fee::bigint*10,
  case when o.publishing then 'ثبت و تبلیغ کارگاه' else 'شهریه کارگاه' end,
  case o.gateway when 'zibal' then 'زیبال' when 'digipay' then 'دیجی‌پی' else 'کیف پول' end,
  coalesce(o.receipt,''),'',case when o.publishing then 'publication' else 'workshop' end,
  case when o.outcome='manual' then 'review' when o.gateway='credit' then 'credit' else 'posted' end,false,null
from workshop_private.orders o where o.outcome in ('confirmed','manual') and o.fee>0 and o.confirmed_at is not null
union all
select 'refund:'||r.id,(coalesce(r.processed,r.created) at time zone 'Asia/Tehran')::date,'out',r.amount::bigint*10,
  'استرداد کارگاه',case r.destination when 'credit' then 'کیف پول' when 'zibal' then 'زیبال' else 'دیجی‌پی' end,
  coalesce(r.reference,''),'سفارش '||r.oid,'refund',
  case when r.processed is null then 'pending' when r.destination='credit' then 'credit' else 'posted' end,false,null
from workshop_private.refunds r
union all
select 'settlement:'||s.id,(coalesce(s.paid,s.requested) at time zone 'Asia/Tehran')::date,'out',s.amount*10,
  'تسویه مدرس','بانک',coalesce(s.reference,''),'','settlement',
  case when s.paid is null then 'pending' else 'posted' end,false,null
from workshop_private.sessions s where coalesce(s.paid,s.requested) is not null and s.amount>0;

revoke all on therapist_private.owner_cash from public,anon,authenticated;

-- A single database snapshot for all pages, totals and exports, independent of REST row caps.
create function public.panah_cash_report(p_start date,p_end date)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform therapist_private.actor(true);
  if p_start is null or p_end is null or p_end-p_start not between 0 and 365 then
    raise exception 'invalid_period';
  end if;
  return (select coalesce(jsonb_agg(to_jsonb(c)||jsonb_build_object('rial',c.rial::text)
    order by c.day desc,c.id),'[]'::jsonb) from therapist_private.owner_cash c
    where c.day between p_start and p_end);
end $$;

revoke all on function public.panah_cash_report(date,date), public.panah_cash_void(uuid,text),
  public.panah_cash_record(uuid,date,text,bigint,text,text,text,text) from public,anon;
grant execute on function public.panah_cash_report(date,date), public.panah_cash_void(uuid,text),
  public.panah_cash_record(uuid,date,text,bigint,text,text,text,text) to authenticated;
commit;
