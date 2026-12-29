-- ════════════════════════════════════════════════════════════════════════════
-- 123 — The webhook secret lives only in Vault
--
-- `notify` asks the database whether the secret it was sent matches, so the
-- value never has to be copied into the function's secrets. It is generated
-- here and nobody needs to see it. Deploy `notify` before creating it: the
-- moment the secret exists, the triggers of 106 start sending.
-- Paste into the SQL editor (never `db push`). Safe to re-run.
-- Rollback (stops all notification email):
--   delete from vault.secrets where name = 'notify_webhook_secret';
-- ════════════════════════════════════════════════════════════════════════════

create or replace function public.notify_secret_matches(p_secret text)
returns boolean
language sql
stable
security definer
set search_path = public, vault
as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'notify_webhook_secret' and decrypted_secret = p_secret
  );
$$;

revoke all on function public.notify_secret_matches(text) from public, anon, authenticated;
grant execute on function public.notify_secret_matches(text) to service_role;

select vault.create_secret(
  replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  'notify_webhook_secret'
)
where not exists (select 1 from vault.secrets where name = 'notify_webhook_secret');
