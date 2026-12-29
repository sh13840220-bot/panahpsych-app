import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { dispatch, pushPayload } from '../supabase/functions/owner-push/dispatch.ts';
import { asRial, gregorian, jalali, totals, yearRange } from '../src/operations/ledgerModel.ts';

const owner = crypto.randomUUID(), user = crypto.randomUUID(), id = crypto.randomUUID();
const db = new PGlite();
const sql = name => readFileSync('supabase/migrations/' + name + '.sql','utf8');
await db.exec(`
  create role anon;
  create role authenticated;
  create role service_role;
  create schema auth;
  create schema vault;
  create table vault.decrypted_secrets(name text primary key, decrypted_secret text);
  create function vault.create_secret(value text,key_name text) returns void language sql as $$
    insert into vault.decrypted_secrets values(key_name,value)
  $$;
  insert into vault.decrypted_secrets values ('owner_push_cron_secret',repeat('a',64));
  create schema therapist_private;
  create schema workshop_private;
  create schema contract_private;
  create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
  insert into auth.users values ('${owner}',now()),('${user}',now());
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('app.member',true),'')::uuid
  $$;
  create table public.psychologists(id uuid, status text, must_change_password boolean);
  insert into public.psychologists select id,'active',false from auth.users;
  create table public.admin_users(user_id uuid);
  insert into public.admin_users values ('${owner}');
  create table therapist_private.ops_log(actor_id uuid,event text,target text,note text,created_at timestamptz default now());
  create table booking_payments(id uuid,status text,tracking_code text,fee_toman int,created_at timestamptz);
  create table zibal_attempts(payment_id uuid,track text,amount bigint,outcome text,verified_at timestamptz);
  create table digipay_attempts(provider_id uuid,payment_id uuid,tracking text,amount bigint,verified_at timestamptz);
  create table survey_attempts(payment_id uuid,track text,amount bigint,outcome text,verified_at timestamptz);
  create table workshop_private.orders(id uuid,fee int,gateway text,outcome text,confirmed_at timestamptz,publishing boolean,receipt text);
  create table workshop_private.sessions(id uuid,amount bigint,paid timestamptz,requested timestamptz,reference text);
  create table workshop_private.refunds(id uuid,oid uuid,amount int,processed timestamptz,created timestamptz,destination text,reference text);
  create table contract_private.applications(id uuid);
  create table public.contracts(id uuid);
  create table therapist_private.support_ticket_messages(sender_role text,body text);
  create table therapist_private.articles(status text);
`);
await db.exec(sql('20261212115400_owner'));
const articleSql = sql('20261219150000_articles');
await db.exec(articleSql.slice(articleSql.indexOf('create or replace function therapist_private.is_owner('),
  articleSql.indexOf('create or replace function therapist_private.is_verified_pro(')));
await db.exec(sql('20261229205644_owner_ledger'));
await db.exec(sql('20261229205645_owner_notifications'));

async function call(who, fn, ...params) {
  return db.transaction(async tx => {
    await tx.query("select set_config('app.member',$1,true)", [who === 'service' ? '' : who || '']);
    await tx.exec('set local role ' + (who === 'service' ? 'service_role' : who ? 'authenticated' : 'anon'));
    const args = params.map((_, i) => '$' + (i+1)).join(',');
    const { rows } = await tx.query('select public.panah_' + fn + '(' + args + ') val', params);
    return rows[0].val;
  });
}
const day = '2026-03-21';
const report = () => call(owner,'cash_report',day,day);
const manual = [id,day,'out','700','اجاره','حساب کاری','0001','آزمون'];
for (const who of [null,user]) {
  await assert.rejects(call(who,'cash_report',day,day));
  await assert.rejects(call(who,'cash_record',...manual));
  await assert.rejects(call(who,'owner_device','status'));
}
await assert.rejects(call(owner,'owner_claim'));
const token = 'a'.repeat(64);
for (const who of [null,user,owner]) await assert.rejects(call(who,'owner_runtime',token));
assert.equal(await call('service','owner_runtime','b'.repeat(64)),null);
assert.equal((await call('service','owner_runtime',token)).publicKey,null);
const pair = await call('service','owner_runtime',token,'x'.repeat(87),'y'.repeat(43));
assert.equal(pair.publicKey,'x'.repeat(87));
assert.deepEqual(await call('service','owner_runtime',token,'z'.repeat(87),'w'.repeat(43)),pair);
const publicInfo = await call(owner,'owner_device','status');
assert.equal(publicInfo.publicKey,pair.publicKey);
assert(!JSON.stringify(publicInfo).includes(pair.privateKey));
await assert.rejects(call(owner,'cash_report','2024-01-01','2026-01-02'));
await assert.rejects(call(owner,'cash_record',...manual.map((v,i)=>i===3?'-3':v)));
await call(owner,'cash_record',...manual);
await call(owner,'cash_record',...manual);
await assert.rejects(call(owner,'cash_record',...manual.map((v,i)=>i===3?'500':v)));
await assert.rejects(call(owner,'cash_record',crypto.randomUUID(),...manual.slice(1)));
assert.equal((await report()).length,1);
await db.exec(`
  insert into booking_payments values
    ('${id}','confirmed','zibal-45',100,'2026-03-18'),
    (gen_random_uuid(),'confirmed','pay',80,'2026-03-21'),
    (gen_random_uuid(),'review','not-paid',9999,'2026-03-21');
  insert into zibal_attempts values ('${id}','45',1000,'confirmed','2026-03-20T20:30Z');
  insert into digipay_attempts select gen_random_uuid(),id,'pay',800,'2026-03-21' from booking_payments where tracking_code='pay';
  insert into survey_attempts values (gen_random_uuid(),'0044',200,'confirmed','2026-03-21'),
    (gen_random_uuid(),'0045',5000,'confirmed','2026-03-21T20:30Z');
  insert into workshop_private.orders values
    (gen_random_uuid(),30,'credit','confirmed','2026-03-21',false,null),
    (gen_random_uuid(),20,'digipay','manual','2026-03-21',false,'test'),
    (gen_random_uuid(),10,'zibal','confirmed','2026-03-21',true,'test');
  insert into workshop_private.sessions values(gen_random_uuid(),40,'2026-03-21','2026-03-19','ref');
  insert into workshop_private.refunds values
    (gen_random_uuid(),gen_random_uuid(),20,'2026-03-21','2026-03-17','credit',null),
    (gen_random_uuid(),gen_random_uuid(),15,'2026-03-21','2026-03-17','zibal','ref'),
    (gen_random_uuid(),gen_random_uuid(),15,null,'2026-03-21','zibal',null);
`);
assert.deepEqual(totals(await report()),{income:2100n,expense:1250n,net:850n,checks:2});
await assert.rejects(call(user,'cash_void',id,'لغو سند'));
await call(owner,'cash_void',id,'ثبت اشتباه');
await assert.rejects(call(owner,'cash_void',id,'ثبت اشتباه'));
assert.equal(totals(await report()).net,1550n);
assert.equal((await report()).find(r => r.source==='manual').void_reason,'ثبت اشتباه');
assert.equal((await db.query('select count(*) n from therapist_private.ops_log')).rows[0].n,2);
assert.equal(gregorian('۱۴۰۵/۰۱/۰۱'),day);
assert.equal(jalali(day),'1405/01/01');
assert.equal(gregorian('1404/12/30'),'');
assert.equal(yearRange(1403)[1],'1403/12/30');
assert.equal(asRial('۱٬۲۰۰','toman'),'12000');
assert.equal(asRial('۲.۵','rial'),'');
assert.equal(asRial('0','toman'),'');

const endpoint = 'https://fcm.googleapis.com/fcm/send/synthetic';
const enable = (url=endpoint) => call(owner,'owner_device','enable',url,'x'.repeat(87),'y'.repeat(22));
await assert.rejects(enable('https://example.org/fcm/send/invalid'));
await enable();
const status = () => call(owner,'owner_device','status',endpoint);
assert.equal((await enable()).count,1);
await db.exec("insert into public.contracts values(gen_random_uuid()); insert into contract_private.applications values(gen_random_uuid())");
await db.exec("insert into therapist_private.support_ticket_messages values('user','private-body'),('admin','private-reply')");
await db.exec("insert into therapist_private.articles values('draft'); update therapist_private.articles set status='submitted'; update therapist_private.articles set status='in_review'");
const jobs = await call('service','owner_claim');
assert.deepEqual(jobs.map(j=>j.topic).sort(),['applications','articles','contracts','tickets']);
assert.equal((await call('service','owner_claim')).length,0);
assert(!JSON.stringify(jobs).includes('private-body'));
assert.throws(()=>pushPayload({...jobs[0],endpoint:'https://example.com/'}));
const ack = (j,s) => call('service','owner_ack',j.id,j.lease,s);
await call('service','owner_ack',jobs[0].id,crypto.randomUUID(),200);
assert.equal((await status()).pending,4);
const result = await dispatch(jobs,async (j,payload) => {
  assert(!payload.includes('private-body') && !payload.includes(endpoint));
  assert.equal(JSON.parse(payload).url,'/?section='+j.topic);
  return j.topic==='tickets' ? 503 : 201;
},ack);
assert.equal(result.accepted,3);
assert.equal((await status()).pending,1);
await db.exec("update therapist_private.owner_deliveries set due=now()");
await ack((await call('service','owner_claim'))[0],410);
assert.equal((await status()).enabled,false);
await enable();
await call(owner,'owner_device','test',endpoint);
await call(owner,'owner_device','disable',endpoint);
assert.equal((await call('service','owner_claim')).length,0);
await enable();
await call(owner,'owner_device','test',endpoint);
await db.exec("update public.psychologists set status='inactive'");
assert.equal((await call('service','owner_claim')).length,0);
await db.exec("update public.psychologists set status='active'");
await db.exec(readFileSync('ops/owner-rollback.sql','utf8'));
await assert.rejects(report());
await assert.rejects(call('service','owner_claim'));
assert.equal((await db.query('select count(*) n from therapist_private.cash_entries')).rows[0].n,1);
await db.close();
console.log('PASS owner access, cash sources, dates, amounts, voids, protected event queue, retry, revocation & rollback');
