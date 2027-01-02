-- smallbigroom-chambrette.com (Rwanda) — Live Supabase schema & RLS policies
-- Matches the live `public.listings` column names:
--   owner_id, listing_kind, property_type, title, description, city,
--   neighborhood, price_rwf, billing_period, deposit_rwf, bills_included,
--   furnished, available_from, is_active, contact_phone, images, created_at

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_initials text,
  occupation text,
  phone_whatsapp text,
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Profiles are viewable by everyone"
  on public.profiles for select using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update using (auth.uid() = id);

-- 2. LISTINGS
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete set null,
  listing_kind text not null check (listing_kind in ('available', 'wanted')),
  property_type text not null check (property_type in (
    'SmallBigRooms',
    'Chambrette',
    'Apartments',
    'Shared accommodation',
    'Flats',
    'Houses'
  )),
  title text not null,
  description text not null,
  city text not null,
  neighborhood text not null,
  price_rwf integer not null check (price_rwf > 0),
  billing_period text not null default 'month' check (billing_period in ('month', 'night')),
  deposit_rwf integer check (deposit_rwf is null or deposit_rwf >= 0),
  bills_included boolean not null default false,
  furnished boolean not null default true,
  available_from date not null,
  is_active boolean not null default true,
  contact_phone text not null,
  images text[] not null default '{}',
  amenities text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists listings_kind_created_idx on public.listings (listing_kind, created_at desc);
create index if not exists listings_active_idx on public.listings (is_active);
create index if not exists listings_city_idx on public.listings (city);
create index if not exists listings_property_type_idx on public.listings (property_type);
create index if not exists listings_price_rwf_idx on public.listings (price_rwf);

alter table public.listings enable row level security;

create policy "Active listings are publicly readable"
  on public.listings for select using (is_active = true);

create policy "Authenticated users can create listings"
  on public.listings for insert with check (auth.uid() = owner_id);

create policy "Owners can update their own listings"
  on public.listings for update using (auth.uid() = owner_id);

create policy "Owners can delete their own listings"
  on public.listings for delete using (auth.uid() = owner_id);

-- 3. SAVED_LISTINGS
create table if not exists public.saved_listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, listing_id)
);

alter table public.saved_listings enable row level security;

create policy "Users can view their own saved listings"
  on public.saved_listings for select using (auth.uid() = user_id);

create policy "Users can save listings"
  on public.saved_listings for insert with check (auth.uid() = user_id);

create policy "Users can remove their own saved listings"
  on public.saved_listings for delete using (auth.uid() = user_id);

-- 4. MESSAGES
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  receiver_id uuid references public.profiles(id) on delete set null,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.messages enable row level security;

create policy "Users can view messages they sent or received"
  on public.messages for select using (auth.uid() = sender_id or auth.uid() = receiver_id);

create policy "Authenticated users can send messages"
  on public.messages for insert with check (auth.uid() = sender_id);

-- 5. REPORTS
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  reporter_id uuid references public.profiles(id) on delete set null,
  reason text not null,
  details text,
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;

create policy "Anyone can submit a listing report"
  on public.reports for insert with check (true);

create policy "Reporters can view their own reports"
  on public.reports for select using (auth.uid() = reporter_id);

-- 6. STORAGE BUCKET (`listing-images`)
-- Ensure bucket `listing-images` exists and is marked Public in Supabase Storage.
-- Suggested storage policies:
--   SELECT: public read on bucket_id = 'listing-images'
--   INSERT: authenticated users where bucket_id = 'listing-images'
--           and (storage.foldername(name))[1] = auth.uid()::text
--   DELETE: authenticated users where bucket_id = 'listing-images'
--           and (storage.foldername(name))[1] = auth.uid()::text

-- 7. AFTER THIS FILE, run these in order:
--   supabase/migrations/20261231_flatshare_features.sql
--   supabase/migrations/20261231_trust_messages_profiles.sql
--   supabase/migrations/20261231_private_phone_numbers.sql
--   supabase/migrations/20270101_contact_email.sql
--   supabase/migrations/20270102_ad_approval.sql (see supabase/APPROVAL.md)
--   supabase/migrations/20270102_admin_email.sql
-- For email alerts, see supabase/alerts/README.md.
