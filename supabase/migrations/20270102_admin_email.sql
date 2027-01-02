-- Lets the email alerts tell admins about ads and profile photos that wait for
-- approval. Run after 20270102_ad_approval.sql, before updating the send-alerts
-- function. Nothing is changed or deleted, and running it twice is safe.

begin;

-- Everything sent in up to this moment has been emailed about. It starts in the
-- past, so the first email also covers what is waiting now.
alter table public.sbr_admins
  add column if not exists last_alerted_at timestamptz not null default 'epoch';

grant select on public.sbr_admins, public.sbr_avatar_reviews to service_role;
grant update (last_alerted_at) on public.sbr_admins to service_role;

commit;

notify pgrst, 'reload schema';
