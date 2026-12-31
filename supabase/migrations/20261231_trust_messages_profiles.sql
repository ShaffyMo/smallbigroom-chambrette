-- Account fixes, read receipts, profile photos and email alert settings.
-- Run once in the Supabase SQL editor, after 20261231_flatshare_features.sql.
--
-- No ad, message or member is deleted. Running it twice is safe.

begin;

-- ───────────── 1. PROFILES ─────────────

alter table public.profiles
  add column if not exists phone_whatsapp text,
  add column if not exists is_verified boolean not null default false,
  add column if not exists avatar_initials text,
  add column if not exists avatar_url text
    check (avatar_url ~ '^https://' and char_length(avatar_url) <= 1000),
  add column if not exists bio text check (char_length(bio) <= 500);

-- A member may leave these empty
alter table public.profiles
  alter column phone_whatsapp drop not null,
  alter column avatar_initials drop not null,
  alter column occupation drop not null;

alter table public.profiles enable row level security;

drop policy if exists "sbr profiles are public" on public.profiles;
create policy "sbr profiles are public"
  on public.profiles for select using (true);

drop policy if exists "sbr members create their profile" on public.profiles;
create policy "sbr members create their profile"
  on public.profiles for insert to authenticated with check (auth.uid() = id);

drop policy if exists "sbr members edit their profile" on public.profiles;
create policy "sbr members edit their profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

-- Members can write these fields only. The verified badge is not one of them:
-- grant it from the Supabase table editor.
revoke insert, update on public.profiles from anon, authenticated;
grant insert (id, full_name, phone_whatsapp, occupation, avatar_url, bio)
  on public.profiles to authenticated;
grant update (id, full_name, phone_whatsapp, occupation, avatar_url, bio)
  on public.profiles to authenticated;

-- Every new account gets a profile, also when the email is confirmed later.
create or replace function public.sbr_create_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone_whatsapp)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120),
    left(coalesce(new.raw_user_meta_data ->> 'phone', ''), 40)
  )
  on conflict (id) do nothing;
  return new;
exception when others then
  -- Never block a sign-up. The site creates a missing profile at sign-in.
  raise warning 'sbr_create_profile: %', sqlerrm;
  return new;
end
$$;

revoke execute on function public.sbr_create_profile() from public, anon, authenticated;

drop trigger if exists sbr_create_profile on auth.users;
create trigger sbr_create_profile
  after insert on auth.users
  for each row execute function public.sbr_create_profile();

-- Accounts that signed up before this and never got a profile
insert into public.profiles (id, full_name, phone_whatsapp)
select
  id,
  left(coalesce(raw_user_meta_data ->> 'full_name', ''), 120),
  left(coalesce(raw_user_meta_data ->> 'phone', ''), 40)
from auth.users
on conflict (id) do nothing;

-- ───────────── 2. OCCUPIED ADS ─────────────

-- Owners keep seeing their own ads after marking them occupied.
drop policy if exists "sbr owners see their own ads" on public.listings;
create policy "sbr owners see their own ads"
  on public.listings for select to authenticated using (auth.uid() = owner_id);

-- ───────────── 3. MESSAGES ─────────────

alter table public.messages
  add column if not exists sender_contact text,
  add column if not exists is_read boolean default false,
  add column if not exists emailed_at timestamptz;
alter table public.messages alter column sender_contact drop not null;
update public.messages set is_read = false where is_read is null;
alter table public.messages
  alter column is_read set default false,
  alter column is_read set not null;

create index if not exists messages_unread_idx
  on public.messages (receiver_id) where not is_read;

alter table public.messages enable row level security;

drop policy if exists "sbr members read their messages" on public.messages;
create policy "sbr members read their messages"
  on public.messages for select to authenticated
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

drop policy if exists "sbr members send messages" on public.messages;
create policy "sbr members send messages"
  on public.messages for insert to authenticated
  with check (auth.uid() = sender_id);

drop policy if exists "sbr receivers mark messages read" on public.messages;
create policy "sbr receivers mark messages read"
  on public.messages for update to authenticated
  using (auth.uid() = receiver_id) with check (auth.uid() = receiver_id);

-- The receiver can change the read mark, never the message itself.
revoke update on public.messages from anon, authenticated;
grant select, insert on public.messages to authenticated;
grant update (is_read) on public.messages to authenticated;

-- ───────────── 4. EMAIL ALERT SETTINGS ─────────────

-- Separate from profiles, because profiles are public.
create table if not exists public.notification_settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  email_messages boolean not null default true,
  email_searches boolean not null default true,
  language text not null default 'en' check (language in ('en', 'fr')),
  unsubscribe_token uuid not null unique default gen_random_uuid()
);

alter table public.notification_settings enable row level security;

drop policy if exists "sbr members manage their settings" on public.notification_settings;
create policy "sbr members manage their settings"
  on public.notification_settings for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke all on public.notification_settings from anon, authenticated;
grant select on public.notification_settings to authenticated;
grant insert (user_id, email_messages, email_searches, language)
  on public.notification_settings to authenticated;
grant update (user_id, email_messages, email_searches, language)
  on public.notification_settings to authenticated;
grant select, insert, update on public.notification_settings to service_role;

alter table public.saved_searches
  add column if not exists last_emailed_at timestamptz not null default now();

grant select, update on public.saved_searches to service_role;
grant select, update on public.messages to service_role;
grant select on public.profiles, public.listings to service_role;

commit;

notify pgrst, 'reload schema';
