# Supabase setup

The site remains static on GitHub Pages. Supabase provides the database and
server-side functions used by the contact form and visit tracking.

## Configure a Supabase project

1. Create a Supabase project and install the Supabase CLI.
2. From the repository root, authenticate and link the project:

   ```sh
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   ```

3. Apply the database migration and configure the allowed browser origins:

   ```sh
   supabase db push
   supabase secrets set ALLOWED_ORIGINS=https://raipv.github.io,http://localhost:4173,http://127.0.0.1:4173
   supabase secrets set SLACK_WEBHOOK_URL=YOUR_SLACK_INCOMING_WEBHOOK_URL
   ```

   Keep the allowed origins limited to the deployed site and any local
   development origins you need. Create an incoming webhook for the Slack
   channel where contact notifications should appear. Set its URL as the
   `SLACK_WEBHOOK_URL` secret; never add it to `backend-config.js` or other
   browser code. Contact details are sent to that channel after they are saved.
   If Slack is not configured or a notification fails, the submission remains
   saved and the form still reports success.

4. Deploy both functions:

   ```sh
   supabase functions deploy submit-contact
   supabase functions deploy track-visit
   ```

   The functions use the project URL and service-role key supplied by Supabase
   at runtime. Never copy a service-role key into this repository or the
   browser.

5. In `backend-config.js`, set `supabaseUrl` and `supabasePublishableKey` using
   the project's public project URL and **Publishable key** (starts with
   `sb_publishable_`). This key is designed for browser use. The Edge Functions
   accept public requests and validate their inputs; direct table access is
   blocked by RLS and database grants. Never use a secret key in this file. The
   `enabled` setting is intentionally `false` until the migration and functions
   are deployed and verified.

6. After confirming both functions and the migration work, set `enabled` to
   `true`. Deploy the site to GitHub Pages and test the form and
   Updates-triggered visit tracking on the deployed domain.

## Reviewing stored data

The migration sets the database's default timezone to `Asia/Kolkata` (IST).
This changes how `timestamptz` values are displayed; it does not shift or rewrite
the stored instants. The setting applies to new database sessions, so reconnect
existing sessions after applying the migration. Verify it in the SQL Editor:

```sql
show timezone;
```

- View contact submissions in the Supabase dashboard under **Table Editor** →
  `contact_submissions`.
- View visit totals by date and page in the SQL Editor:

  ```sql
  select
    date_trunc('day', created_at)::date as visit_date,
    page_path,
    count(*) as visits
  from public.portfolio_page_views
  group by visit_date, page_path
  order by visit_date desc, visits desc;
  ```

Each click on the **Updates** button records a visit. There is no analytics
consent prompt or Privacy settings control. The analytics table stores page
paths and timestamps only; it does not store raw IP addresses, names, email
addresses, or messages.

The contact form requires explicit consent before submission. It includes
server-side field validation and a honeypot; inspect the Supabase dashboard
regularly and add stronger anti-spam controls before promoting the form widely.
The form's consent text also explains that submitted contact details are sent
to the configured Slack channel.
These functions are public endpoints because the static site has no user login.
The CORS origin list controls browser access, not direct HTTP clients. Add a
server-verified anti-spam control such as Turnstile or rate limiting before
widely promoting the form.

No automatic data-retention policy is configured. Decide how long to retain
contact submissions before launch, and periodically delete records that are no
longer needed from the Supabase dashboard.
