-- Makes the phone number in a member's profile private to that member.
-- The number on an ad is separate and stays public.
--
-- Run this only after the site version that reads profiles without the phone
-- number is live. Nothing is deleted, and running it twice is safe.

begin;

-- Lets signed-in members read their own number, and only theirs
create or replace function public.sbr_my_phone()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select phone_whatsapp from public.profiles where id = auth.uid()
$$;

revoke execute on function public.sbr_my_phone() from public, anon;
grant execute on function public.sbr_my_phone() to authenticated;

revoke select on public.profiles from anon, authenticated;
grant select (id, full_name, avatar_initials, occupation, is_verified, created_at, avatar_url, bio)
  on public.profiles to anon, authenticated;

commit;

notify pgrst, 'reload schema';
