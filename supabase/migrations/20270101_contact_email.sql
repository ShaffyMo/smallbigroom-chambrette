-- Lets owners and seekers put an email address on an ad, next to the phone.
-- It is optional and public, like the rest of the ad. Nothing is changed or
-- deleted, and running it twice is safe.

alter table public.listings
  add column if not exists contact_email text
    check (contact_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
      and char_length(contact_email) <= 254);

notify pgrst, 'reload schema';
