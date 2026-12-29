-- ════════════════════════════════════════════════════════════════════════════
-- 122 — Daily summary email to super admins
--
-- pg_cron calls the `notify` function once a day at 05:00 UTC (08:00 Damascus).
-- Uses the same Vault secret as migration 106: with no secret it does nothing.
-- Deploy the updated `notify` function first. Paste into the SQL editor (never
-- `db push`). Safe to re-run: cron.schedule replaces a job of the same name.
-- Rollback: select cron.unschedule('waraq-daily-digest');
-- ════════════════════════════════════════════════════════════════════════════

do $$
begin
  if to_regprocedure('public.notify_email_webhook()') is null then
    raise exception 'Preflight failed: apply migration 106 first';
  end if;
end $$;

create extension if not exists pg_cron;

select cron.schedule(
  'waraq-daily-digest',
  '0 5 * * *',
  $job$
  select net.http_post(
    url     := 'https://lkdbinrwojvrchunzqfq.supabase.co/functions/v1/notify',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-webhook-secret', s.decrypted_secret),
    body    := jsonb_build_object('type', 'INSERT', 'table', 'daily_digest', 'record', jsonb_build_object()),
    timeout_milliseconds := 30000
  )
  from vault.decrypted_secrets s
  where s.name = 'notify_webhook_secret';
  $job$
);
