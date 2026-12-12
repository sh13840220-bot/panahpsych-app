create schema if not exists therapist_private;
revoke all on schema therapist_private from public,anon,authenticated;
create table therapist_private.details(
 owner_id uuid primary key references public.psychologists(id) on delete cascade,
 degree text, license text, experience text, specialty text, services text[], phone text,
 address text, birth date, photo text, completed_at timestamptz, iban text
);
create table therapist_private.requests(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.psychologists(id),
 previous text, proposed text not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now(), reviewed_at timestamptz,
 reviewer uuid references auth.users(id), reason text
);
create unique index one_pending_iban on therapist_private.requests(owner_id) where status='pending';
alter table therapist_private.details enable row level security;
alter table therapist_private.requests enable row level security;
revoke all on all tables in schema therapist_private from public,anon,authenticated;

create function therapist_private.iban(raw text) returns text language plpgsql immutable set search_path='' as $$
declare digits text := regexp_replace(upper(translate(raw,'۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩','01234567890123456789')),'[[:space:]-]','','g');
begin
 digits:=regexp_replace(digits,'^IR','');
 if digits ~ '^[0-9]{24}$' and left(digits,2)::int between 2 and 98 then
   if mod((substr(digits,3)||'1827'||left(digits,2))::numeric,97)=1 then return 'IR'||digits; end if;
 end if;
 return null;
exception when invalid_text_representation then return null;
end $$;

create function therapist_private.actor(manager boolean default false) returns uuid
language plpgsql stable set search_path='' as $$
declare who uuid:=auth.uid();
begin
 if not exists(select from public.psychologists where id=who and status='active' and not must_change_password)
 or (manager and not exists(select from public.admin_users where user_id=who)) then raise insufficient_privilege; end if;
 return who;
end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('therapist-portraits','therapist-portraits',true,1048576,array['image/jpeg']);
create policy portrait_upload on storage.objects for insert to authenticated with check(
 bucket_id='therapist-portraits' and name ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}\.jpg$'
 and split_part(name,'/',1)=(select auth.uid())::text
 and exists(select from public.psychologists where id=(select auth.uid()) and status='active' and not must_change_password));

create function public.therapist_home() returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid:=therapist_private.actor(); result jsonb;
begin
 select jsonb_build_object('id',p.id,'admin',exists(select from public.admin_users where user_id=who),
 'degree',coalesce(d.degree,b.degree,''),'license',coalesce(d.license,c.medical_id,''),
 'experience',coalesce(d.experience,''),'specialty',coalesce(d.specialty,p.specialty,''),
 'services',coalesce(d.services,'{}'::text[]),'phone',coalesce(d.phone,nullif(p.phone,''),c.phone,''),
 'address',coalesce(d.address,c.address,''),'birth',d.birth,'photo',d.photo,
 'complete',d.completed_at is not null,'iban',coalesce(d.iban,therapist_private.iban(c.sheba)),
 'requests',coalesce((select jsonb_agg(to_jsonb(r)-'reviewer'-'owner_id' order by r.created_at desc)
 from therapist_private.requests r where r.owner_id=who),'[]'::jsonb)) into result
 from public.psychologists p join auth.users u on u.id=p.id
 left join therapist_private.details d on d.owner_id=p.id
 left join public.booking_profiles b on b.psychologist_id=p.id
 left join lateral (select * from public.contracts where is_approved and lower(trim(email))=lower(u.email)
 order by created_at desc limit 1) c on true where p.id=who;
 return result;
end $$;

create function public.save_therapist_profile(fields jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid:=therapist_private.actor(); k text; modes text[]; dob date:=(fields->>'birth')::date;
 path text:=fields->>'photo'; previous jsonb:=public.therapist_home();
begin
 foreach k in array array['degree','license','experience','specialty','phone','address'] loop
 if coalesce(length(trim(fields->>k)),0) not between 1 and 500 then raise exception 'invalid fields'; end if;
 if k in ('degree','license') and previous->>k<>'' and trim(fields->>k)<>trim(previous->>k) then raise exception 'verified field'; end if;
 end loop;
 modes:=array(select distinct jsonb_array_elements_text(fields->'services'));
 if cardinality(modes)=0 or not modes <@ array['online','phone','in_person']
 or dob is null or dob>=current_date or dob<date '1900-01-01'
 or fields->>'phone' !~ '^09[0-9]{9}$' then raise exception 'invalid details'; end if;
 if split_part(path,'/',1)<>who::text or not exists(select from storage.objects where bucket_id='therapist-portraits' and name=path and owner_id=who::text)
 then raise exception 'portrait required'; end if;
 insert into therapist_private.details(owner_id,degree,license,experience,specialty,services,phone,address,birth,photo,completed_at)
 values(who,trim(fields->>'degree'),trim(fields->>'license'),trim(fields->>'experience'),trim(fields->>'specialty'),modes,
 fields->>'phone',trim(fields->>'address'),dob,path,now())
 on conflict(owner_id) do update set degree=excluded.degree,license=excluded.license,experience=excluded.experience,
 specialty=excluded.specialty,services=excluded.services,phone=excluded.phone,address=excluded.address,birth=excluded.birth,
 photo=excluded.photo,completed_at=excluded.completed_at;
 update public.psychologists set specialty=trim(fields->>'specialty') where id=who;
 insert into public.booking_profiles(psychologist_id,degree,photo_url) values(who,trim(fields->>'degree'),
 'https://acacyggmexbcbuggzwba.supabase.co/storage/v1/object/public/therapist-portraits/'||path)
 on conflict(psychologist_id) do update set degree=excluded.degree,photo_url=excluded.photo_url;
 return public.therapist_home();
end $$;

create function public.request_iban(proposed_iban text) returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid:=therapist_private.actor(); val text:=therapist_private.iban(proposed_iban); old_value text;
begin
 perform 1 from therapist_private.details where owner_id=who and completed_at is not null for update;
 if not found then raise insufficient_privilege; end if;
 old_value:=public.therapist_home()->>'iban';
 if val is null or val=old_value then raise exception 'invalid iban'; end if;
 insert into therapist_private.requests(owner_id,previous,proposed) values(who,old_value,val);
 return public.therapist_home();
end $$;

create function public.therapist_admin() returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform therapist_private.actor(true);
 return jsonb_build_object('people',coalesce((select jsonb_agg(jsonb_build_object('name',p.full_name,'status',p.status,
 'password',p.must_change_password,'complete',d.completed_at is not null) order by p.created_at desc)
 from public.psychologists p left join therapist_private.details d on p.id=d.owner_id),'[]'::jsonb),
 'requests',coalesce((select jsonb_agg((to_jsonb(r)-'owner_id'-'reviewer')||jsonb_build_object('name',p.full_name,'username',p.username)
 order by (r.status='pending') desc,r.created_at desc) from therapist_private.requests r join public.psychologists p on p.id=r.owner_id),'[]'::jsonb));
end $$;

create function public.review_iban(ticket uuid,approve boolean,note text default '') returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid:=therapist_private.actor(true); item therapist_private.requests;
begin
 select * into item from therapist_private.requests where id=ticket and status='pending' for update;
 if not found or approve is null then raise exception 'ticket unavailable'; end if;
 if approve then
 update therapist_private.details set iban=item.proposed where owner_id=item.owner_id;
 if not found then raise exception 'profile unavailable'; end if;
 elsif nullif(trim(note),'') is null then raise exception 'reason required'; end if;
 update therapist_private.requests set status=case when approve then 'approved' else 'rejected' end,
 reviewed_at=now(),reviewer=who,reason=left(trim(note),500) where id=ticket;
 return public.therapist_admin();
end $$;

-- Only the manager may import a matched response. Never replace a reviewed payout account.
create function public.import_therapist_form(response jsonb) returns boolean language plpgsql security definer set search_path='' as $$
declare person uuid;
begin
 perform therapist_private.actor(true);
 select p.id into person from public.psychologists p join auth.users u on u.id=p.id
 where lower(u.email)=lower(trim(response->>'email')) and trim(p.full_name)=trim(response->>'name')
 and u.email_confirmed_at is not null;
 if person is null then return false; end if;
 insert into therapist_private.details(owner_id,degree,license,experience,specialty,services,phone,iban,address,birth)
 values(person,nullif(trim(response->>'degree'),''),nullif(trim(response->>'license'),''),
 nullif(trim(response->>'experience'),''),nullif(trim(response->>'specialty'),''),
 array(select jsonb_array_elements_text(response->'services')),nullif(response->>'phone',''),
 therapist_private.iban(response->>'iban'),nullif(trim(response->>'address'),''),nullif(response->>'birth','')::date)
 on conflict(owner_id) do nothing;
 return found;
end $$;
revoke all on function public.therapist_home(),public.save_therapist_profile(jsonb),public.request_iban(text),
 public.therapist_admin(),public.review_iban(uuid,boolean,text),public.import_therapist_form(jsonb) from public,anon;
grant execute on function public.therapist_home(),public.save_therapist_profile(jsonb),public.request_iban(text),
 public.therapist_admin(),public.review_iban(uuid,boolean,text),public.import_therapist_form(jsonb) to authenticated;
