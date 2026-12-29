-- After both migrations. Stop the cron job separately first, if it was enabled.
-- Keep the ledger, history and audit trail intact.
begin;
drop trigger if exists notify_owner_application on contract_private.applications;
drop trigger if exists notify_owner_contract on public.contracts;
drop trigger if exists notify_owner_message on therapist_private.support_ticket_messages;
drop trigger if exists notify_owner_article on therapist_private.articles;
drop trigger if exists notify_owner_submission on therapist_private.articles;
revoke all on function public.panah_cash_report(date,date), public.panah_cash_void(uuid,text),
  public.panah_cash_record(uuid,date,text,bigint,text,text,text,text),
  public.panah_owner_device(text,text,text,text),public.panah_owner_claim(),public.panah_owner_ack(uuid,uuid,int),
  public.panah_owner_runtime(text,text,text)
  from public,anon,authenticated,service_role;
commit;
