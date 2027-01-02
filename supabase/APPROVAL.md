# Ad approval

New ads, changed ads and new photos stay hidden until an admin approves them on
the site, under Check ads (`/admin`).

## Switch it on

Do the steps in this order.

1. **Email alerts.** In Supabase, open Edge Functions > `send-alerts`, replace the
   code with `supabase/functions/send-alerts/index.ts` and deploy. Saved search
   emails pause until step 2 is done. Message emails keep working.
2. **Database.** In the Supabase SQL editor, paste
   `supabase/migrations/20270102_ad_approval.sql`. On the line that starts with
   `admin_email`, put the email you sign in to the site with. Run it.
3. **Site.** Push to GitHub straight after. Until the new site is live, posting an
   ad with photos or changing a profile photo shows an error.

Ads that are already on the site stay public.

## Get an email when something is waiting

1. Run `supabase/migrations/20270102_admin_email.sql` in the SQL editor.
2. Replace the `send-alerts` code with `supabase/functions/send-alerts/index.ts`
   and deploy.

Admins then get one email, within about 10 minutes, for everything sent in since
the last one. It is in the language they use the site in. Other members never
get it.

## How it works

- New photos go to the private bucket `photo-review`. Approving copies them to the
  public bucket `listing-images`. Only admins can add files there.
- Changing the title, description, area, amenities, phone, email or photos sends an
  ad back for approval. Price, dates and the other details change right away.
- Taking an ad down also takes its photos out of the public bucket.

## Add another admin

Run this in the SQL editor, with the email of their account on the site:

```sql
insert into public.sbr_admins (user_id)
select id from auth.users where email = 'their@email.com';
```
