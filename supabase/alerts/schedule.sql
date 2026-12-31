-- Runs the send-alerts function every 10 minutes.
-- Run this last, after the function is deployed and its settings are saved.
-- Replace YOUR-PROJECT-REF below with your own (Project Settings > General).
-- Running it twice is safe.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- A password shared by the schedule and the function. It is created here and
-- stays in the database, so there is nothing to copy.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'sbr_alerts_secret') then
    perform vault.create_secret(
      gen_random_uuid()::text || gen_random_uuid()::text,
      'sbr_alerts_secret'
    );
  end if;
end
$$;

create or replace function public.sbr_check_alerts_secret(candidate text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from vault.decrypted_secrets
    where name = 'sbr_alerts_secret' and decrypted_secret = candidate
  )
$$;

revoke execute on function public.sbr_check_alerts_secret(text)
  from public, anon, authenticated;
grant execute on function public.sbr_check_alerts_secret(text) to service_role;

select cron.schedule(
  'sbr-send-alerts',
  '*/10 * * * *',
  $$
  select net.http_post(
    url := 'https://YOUR-PROJECT-REF.supabase.co/functions/v1/send-alerts',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-alerts-secret', (
        select decrypted_secret
        from vault.decrypted_secrets
        where name = 'sbr_alerts_secret'
      )
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  )
  $$
);

notify pgrst, 'reload schema';

-- To stop the emails: select cron.unschedule('sbr-send-alerts');
