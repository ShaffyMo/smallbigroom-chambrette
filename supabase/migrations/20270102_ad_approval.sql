-- Ads and photos wait for an admin's approval before anyone else can see them.
--
-- BEFORE RUNNING: in the SQL editor, find the line that starts with admin_email
-- (about 20 lines down) and put the email you sign in to the site with between
-- the quotes. Do not save your email in this file, because the file goes to
-- GitHub. If the email has no account, nothing is changed.
--
-- Ads that are already on the site stay visible. Nothing is deleted, and running
-- this twice is safe. Order of the steps: supabase/APPROVAL.md.

begin;

-- ───────────── 1. ADMINS ─────────────

create table if not exists public.sbr_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- No policy and no grants: only the Supabase dashboard can change this list.
alter table public.sbr_admins enable row level security;
revoke all on public.sbr_admins from anon, authenticated;

do $$
declare
  admin_email text := 'PUT-YOUR-EMAIL-HERE';
  admin_id uuid;
begin
  select id into admin_id
  from auth.users
  where lower(email) = lower(trim(admin_email)) and email_confirmed_at is not null;

  if admin_id is null then
    raise exception 'No confirmed account uses the email "%". On the admin_email line near the top, put the email you sign in to the site with, then run it again. Nothing was changed.', admin_email;
  end if;

  insert into public.sbr_admins (user_id) values (admin_id) on conflict do nothing;
end
$$;

create or replace function public.sbr_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.sbr_admins where user_id = auth.uid())
$$;

revoke execute on function public.sbr_is_admin() from public;
grant execute on function public.sbr_is_admin() to anon, authenticated;

-- ───────────── 2. ADS ─────────────

do $$
begin
  -- Only the first run approves the ads that are already on the site
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'listings'
      and column_name = 'review_status'
  ) then
    alter table public.listings
      add column review_status text not null default 'approved'
        check (review_status in ('pending', 'approved', 'rejected')),
      add column review_note text check (char_length(review_note) <= 500),
      -- When the version now waiting was sent in
      add column submitted_at timestamptz not null default now(),
      -- When the ad was first approved
      add column approved_at timestamptz,
      -- Photos in the private bucket, as paths. `images` holds approved ones only.
      add column pending_images text[] not null default '{}';
    update public.listings set approved_at = created_at, submitted_at = created_at;
    alter table public.listings alter column review_status set default 'pending';
  end if;
end
$$;

create index if not exists listings_review_idx
  on public.listings (review_status, submitted_at);

-- Restrictive: it limits every other read rule on the table, whatever its name.
drop policy if exists "sbr only approved ads are public" on public.listings;
create policy "sbr only approved ads are public"
  on public.listings as restrictive for select
  using (
    review_status = 'approved'
    or auth.uid() = owner_id
    or (select public.sbr_is_admin())
  );

drop policy if exists "sbr admins see all ads" on public.listings;
create policy "sbr admins see all ads"
  on public.listings for select to authenticated
  using ((select public.sbr_is_admin()));

-- Members cannot approve their own ad, and what they change after approval is
-- checked again. Not security definer: current_user must be the caller's role.
create or replace function public.sbr_guard_listing()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  -- Can change without a new check: numbers, dates and fixed choices.
  -- Any other column, including one added later, needs a new check.
  free_columns constant text[] := array[
    'price_rwf', 'billing_period', 'deposit_rwf', 'bills_included', 'furnished',
    'available_from', 'is_active', 'room_type', 'min_stay_months',
    'current_flatmates', 'age', 'gender', 'occupation_group', 'couples',
    'smokers', 'pets', 'buddy_up'
  ];
  photo text;
begin
  -- The dashboard, and the review function below
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if cardinality(new.images) > 0 then
      raise exception 'Photos have to be checked first. Reload the page and try again.';
    end if;
    new.review_status := 'pending';
    new.review_note := null;
    new.approved_at := null;
    new.created_at := now();
    new.submitted_at := clock_timestamp();
  else
    if new.images is distinct from old.images then
      raise exception 'Photos have to be checked first. Reload the page and try again.';
    end if;
    new.id := old.id;
    new.created_at := old.created_at;
    new.review_status := old.review_status;
    new.review_note := old.review_note;
    new.approved_at := old.approved_at;
    new.submitted_at := old.submitted_at;
    if (to_jsonb(new) - free_columns) is distinct from (to_jsonb(old) - free_columns) then
      new.review_status := 'pending';
      new.review_note := null;
      new.submitted_at := clock_timestamp();
    end if;
  end if;

  if cardinality(new.images) + cardinality(new.pending_images) > 5 then
    raise exception 'An ad can have up to 5 photos.';
  end if;
  foreach photo in array new.pending_images loop
    if photo is null
      or split_part(photo, '/', 1) is distinct from auth.uid()::text
      or photo like '%..%'
    then
      raise exception 'Invalid photo.';
    end if;
  end loop;

  return new;
end
$$;

drop trigger if exists sbr_guard_listing on public.listings;
create trigger sbr_guard_listing
  before insert or update on public.listings
  for each row execute function public.sbr_guard_listing();

-- p_submitted_at is the version the admin looked at. If the owner has changed
-- the ad since, the decision is refused so that nothing unseen gets approved.
create or replace function public.sbr_review_listing(
  p_listing uuid,
  p_submitted_at timestamptz,
  p_approve boolean,
  p_note text,
  p_images text[],
  p_pending_images text[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.sbr_is_admin() then
    raise exception 'Only an admin can review ads.' using errcode = '42501';
  end if;

  update public.listings set
    review_status = case when p_approve then 'approved' else 'rejected' end,
    review_note = case when p_approve then null else nullif(trim(p_note), '') end,
    images = p_images,
    pending_images = p_pending_images,
    -- A new ad counts as new from the day people can see it. Searches and email
    -- alerts go by this date, so an ad that waited a few days is not missed.
    created_at = case when p_approve and approved_at is null then now() else created_at end,
    approved_at = case when p_approve then coalesce(approved_at, now()) else approved_at end
  where id = p_listing and submitted_at = p_submitted_at;

  if not found then
    raise exception 'This ad was changed or deleted.' using errcode = 'P0002';
  end if;
end
$$;

revoke execute on function public.sbr_review_listing(uuid, timestamptz, boolean, text, text[], text[])
  from public, anon;
grant execute on function public.sbr_review_listing(uuid, timestamptz, boolean, text, text[], text[])
  to authenticated;

-- ───────────── 3. PROFILE PHOTOS ─────────────

-- They are public next to ads and messages, so they are checked as well.
create table if not exists public.sbr_avatar_reviews (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  path text not null,
  status text not null default 'pending' check (status in ('pending', 'rejected')),
  submitted_at timestamptz not null default now()
);

alter table public.sbr_avatar_reviews enable row level security;
revoke all on public.sbr_avatar_reviews from anon, authenticated;
grant select on public.sbr_avatar_reviews to authenticated;

drop policy if exists "sbr members and admins see photo reviews" on public.sbr_avatar_reviews;
create policy "sbr members and admins see photo reviews"
  on public.sbr_avatar_reviews for select to authenticated
  using (auth.uid() = user_id or (select public.sbr_is_admin()));

-- Members can remove their public photo but not set one.
create or replace function public.sbr_guard_avatar()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
    and new.avatar_url is not null
    and (tg_op = 'INSERT' or new.avatar_url is distinct from old.avatar_url)
  then
    raise exception 'Photos have to be checked first. Reload the page and try again.';
  end if;
  return new;
end
$$;

drop trigger if exists sbr_guard_avatar on public.profiles;
create trigger sbr_guard_avatar
  before insert or update on public.profiles
  for each row execute function public.sbr_guard_avatar();

-- Sends in a new profile photo, or withdraws the waiting one when p_path is null
create or replace function public.sbr_submit_avatar(p_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if p_path is null then
    delete from public.sbr_avatar_reviews where user_id = auth.uid();
    return;
  end if;
  if split_part(p_path, '/', 1) <> auth.uid()::text or p_path like '%..%' then
    raise exception 'Invalid photo.';
  end if;
  insert into public.sbr_avatar_reviews (user_id, path) values (auth.uid(), p_path)
  on conflict (user_id) do update
    set path = excluded.path, status = 'pending', submitted_at = now();
end
$$;

revoke execute on function public.sbr_submit_avatar(text) from public, anon;
grant execute on function public.sbr_submit_avatar(text) to authenticated;

-- Approves with the public address, rejects when p_avatar_url is null
create or replace function public.sbr_review_avatar(
  p_user uuid,
  p_path text,
  p_avatar_url text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.sbr_is_admin() then
    raise exception 'Only an admin can review photos.' using errcode = '42501';
  end if;

  if p_avatar_url is null then
    update public.sbr_avatar_reviews set status = 'rejected'
    where user_id = p_user and path = p_path;
  else
    delete from public.sbr_avatar_reviews where user_id = p_user and path = p_path;
  end if;
  if not found then
    raise exception 'This photo was changed or removed.' using errcode = 'P0002';
  end if;

  if p_avatar_url is not null then
    update public.profiles set avatar_url = p_avatar_url where id = p_user;
  end if;
end
$$;

revoke execute on function public.sbr_review_avatar(uuid, text, text) from public, anon;
grant execute on function public.sbr_review_avatar(uuid, text, text) to authenticated;

-- ───────────── 4. PHOTO STORAGE ─────────────

-- New photos go to a private bucket. An admin's approval copies them to the
-- public one.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photo-review', 'photo-review', false, 5242880,
  array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "sbr admins manage photos" on storage.objects;
create policy "sbr admins manage photos"
  on storage.objects for all to authenticated
  using (bucket_id in ('listing-images', 'photo-review') and (select public.sbr_is_admin()))
  with check (bucket_id in ('listing-images', 'photo-review') and (select public.sbr_is_admin()));

drop policy if exists "sbr members send photos for review" on storage.objects;
create policy "sbr members send photos for review"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'photo-review'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Restrictive rules limit every other storage rule, whatever its name.
-- Only admins can add or replace a file in the public bucket.
drop policy if exists "sbr only admins publish photos" on storage.objects;
create policy "sbr only admins publish photos"
  on storage.objects as restrictive for insert
  with check (bucket_id <> 'listing-images' or (select public.sbr_is_admin()));

drop policy if exists "sbr only admins replace photos" on storage.objects;
create policy "sbr only admins replace photos"
  on storage.objects as restrictive for update
  using (
    bucket_id not in ('listing-images', 'photo-review')
    or (select public.sbr_is_admin())
  )
  with check (
    bucket_id not in ('listing-images', 'photo-review')
    or (select public.sbr_is_admin())
  );

-- Members cannot open a waiting photo, not even their own: being able to would
-- also let them create a link to it and share that.
drop policy if exists "sbr only admins open waiting photos" on storage.objects;
create policy "sbr only admins open waiting photos"
  on storage.objects as restrictive for select
  using (bucket_id <> 'photo-review' or (select public.sbr_is_admin()));

-- Nor delete one, which would let them swap it while it is being checked.
drop policy if exists "sbr only admins delete waiting photos" on storage.objects;
create policy "sbr only admins delete waiting photos"
  on storage.objects as restrictive for delete
  using (bucket_id <> 'photo-review' or (select public.sbr_is_admin()));

commit;

notify pgrst, 'reload schema';
