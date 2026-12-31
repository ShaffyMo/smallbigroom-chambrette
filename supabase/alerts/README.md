# Email alerts

Members get an email about unread messages, and at most about once a day about
new ads that match a saved search. They can turn either off under
My Account > Profile.

## Set up once

1. Run both files in `supabase/migrations/` in the Supabase SQL editor.
2. Create an account at an email service. This code uses [Resend](https://resend.com).
   Add and verify the domain `smallbigroom-chambrette.com` there, then create an
   API key.
3. In Supabase, open Edge Functions and create a function named exactly
   `send-alerts`. Paste in `supabase/functions/send-alerts/index.ts` and deploy.
4. In the function's settings, turn off JWT verification. The function checks
   its own secret instead, and email apps need to reach its unsubscribe link.
5. Under Edge Functions > Secrets, add:
   - `RESEND_API_KEY`: the key from step 2
   - `ALERTS_FROM`: `SmallBigRoom <alerts@smallbigroom-chambrette.com>`
6. Put your project reference in `schedule.sql` and run it in the SQL editor.

## Sign-up emails

Supabase's built-in email only reaches people on your Supabase team. For real
visitors to receive their confirmation email, enter the same email service's SMTP
details under Authentication > Emails > SMTP Settings.

## Changing the code

Edit `supabase/alerts/index.ts`, run `npm run build:alerts`, and deploy the new
`supabase/functions/send-alerts/index.ts`. Do this as well when the search rules
in `src/lib/search.ts` or `src/lib/listingRow.ts` change.
