-- Flatshare features: room and flatmate details, buddy ups, ad numbers and
-- saved searches. Run once in the Supabase SQL editor.
--
-- It only adds things. No ad is changed or deleted, the live site keeps working
-- before and after it, and running it twice is safe.

begin;

-- 1. Property types: accept the new category names as well as the old ones.
--    The site shows old names under their new category, so ads stay as they are.
do $$
declare
  item record;
begin
  for item in
    select conname
    from pg_constraint
    where conrelid = 'public.listings'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%property_type%'
  loop
    execute format('alter table public.listings drop constraint %I', item.conname);
  end loop;
end
$$;

alter table public.listings
  add constraint listings_property_type_check check (property_type in (
    'SmallBigRooms',
    'Chambrette',
    'Apartments',
    'Shared accommodation',
    'Flats',
    'Houses',
    -- names used before the rename
    'Room / Flatshare',
    'Studio',
    'Apartment',
    'House / Villa',
    'Guesthouse / Lodge',
    'Commercial / Office'
  ));

-- 2. Flatshare details. Empty means "not stated".
alter table public.listings
  add column if not exists ref_no bigint generated always as identity (start with 1001),
  add column if not exists room_type text
    check (room_type in ('single', 'double', 'whole')),
  add column if not exists min_stay_months integer
    check (min_stay_months between 1 and 60),
  add column if not exists current_flatmates integer
    check (current_flatmates between 0 and 50),
  add column if not exists age integer check (age between 18 and 120),
  add column if not exists gender text check (gender in ('any', 'female', 'male')),
  add column if not exists occupation_group text
    check (occupation_group in ('any', 'student', 'professional')),
  add column if not exists couples boolean,
  add column if not exists smokers boolean,
  add column if not exists pets boolean,
  add column if not exists buddy_up boolean;

create unique index if not exists listings_ref_no_idx on public.listings (ref_no);

-- 3. Saved searches, private to each member.
create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  label text not null check (char_length(label) <= 200),
  query text not null check (char_length(query) <= 1000),
  last_viewed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, query)
);

alter table public.saved_searches enable row level security;

drop policy if exists "Members manage their own saved searches" on public.saved_searches;
create policy "Members manage their own saved searches"
  on public.saved_searches for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on public.saved_searches to authenticated;

commit;

-- Make the new columns visible to the site straight away.
notify pgrst, 'reload schema';
