create function public.my_visit_rates(changes jsonb default '[]'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); item record;
begin
  if not exists(select 1 from public.psychologists where id=owner_id and status='active') then
    raise insufficient_privilege;
  end if;
  for item in select * from jsonb_to_recordset(changes) as r(kind text,duration_minutes integer,fee_toman integer,remove boolean)
  loop
    if item.remove is true then
      delete from public.visit_rates where psychologist_id=owner_id and kind=item.kind and duration_minutes=item.duration_minutes;
    elsif item.fee_toman is null then
      raise exception 'Missing fee';
    else
      insert into public.visit_rates(psychologist_id,kind,duration_minutes,fee_toman)
      values(owner_id,item.kind,item.duration_minutes,item.fee_toman)
      on conflict(psychologist_id,kind,duration_minutes) do update set fee_toman=excluded.fee_toman;
    end if;
  end loop;
  return (select coalesce(jsonb_object_agg(kind || '_' || duration_minutes,fee_toman::text),'{}'::jsonb)
          from public.visit_rates where psychologist_id=owner_id);
end $$;
revoke all on function public.my_visit_rates(jsonb) from public, anon;
grant execute on function public.my_visit_rates(jsonb) to authenticated;

