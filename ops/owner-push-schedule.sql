-- Separate activation after deploying owner-push and configuring the Vault secrets.
-- The Edge gateway also validates the existing anon JWT. The function additionally
-- requires the independent, random x-panah-cron secret on every call.
begin;
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
do $$
begin
  if not exists(select from vault.secrets where name='owner_push_cron_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'owner_push_cron_secret');
  end if;
  if (select count(*) from vault.decrypted_secrets where name in
      ('owner_push_url','owner_push_anon_jwt','owner_push_cron_secret')
      and length(decrypted_secret)>=32) <> 3 then raise exception 'missing_push_configuration'; end if;
end $$;
select cron.schedule('owner-push-dispatch', '* * * * *', $job$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name='owner_push_url'),
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'Authorization','Bearer '||(select decrypted_secret from vault.decrypted_secrets where name='owner_push_anon_jwt'),
      'x-panah-cron',(select decrypted_secret from vault.decrypted_secrets where name='owner_push_cron_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 30000
  )
  where not exists (select from vault.secrets where name='owner_push_public')
     or exists (select from therapist_private.owner_deliveries where due<=now())
     or extract(hour from now())=0 and extract(minute from now())=0;
$job$);
commit;
