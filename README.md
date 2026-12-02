# Binary Academy portfolio

React, TypeScript, Vite, and Supabase power the public portfolio and its email-restricted admin editor. Public portfolio content is readable without signing in; database RLS policies enforce administrator writes.

## Setup

1. **Create a Supabase project.** Copy its Project URL and publishable key (the legacy `anon` key also works for browser access). Never use a service-role or secret key in the frontend.
2. **Run the database setup (migration).** For a fresh project, paste and run the complete SQL block in [`src/data/supabase-schema-reference.md`](src/data/supabase-schema-reference.md) once in Supabase Dashboard → SQL Editor; it creates the tables, grants, and RLS policies. Do not rerun the `CREATE TABLE` block on an already-provisioned project. This connected project is already provisioned. The repository intentionally has no hand-written migration files; apply future schema changes through the Supabase migration workflow.
3. **Set public client configuration.** Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from Project Settings → API. These are browser-visible public values. Never put service-role keys or secrets in any `VITE_` variable.
4. **Create the admin account.** In Authentication → Users, create the approved user `mdshahariyar8@gmail.com` with a strong password. Disable public signups if not needed. The app login does not create accounts. Both the UI guard and database RLS require this email.
5. **Configure Auth URLs.** In Authentication → URL Configuration, allow the local preview and deployed origin (e.g. `http://localhost:5173/**` plus your production callback/origin URLs).
6. **Configure Storage.** Create a public bucket named `portfolio-assets`. Reads are public so saved media links render on the portfolio; insert/update/delete are restricted by storage RLS to the approved admin email.
7. **Run and deploy.** Use the app's configured Vite development server, then deploy the frontend to your preferred static host. Set the two public Vite variables in the host's frontend environment settings as well.

### Environment variables

| Variable | Exposure | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Public | Supabase project API URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public | Browser-safe publishable/anon key |

There is no `.env` or `.env.local` in the repository. `.env.example` contains placeholders only. The client has public fallback values for the currently connected project, so the current preview still works without a local env file. No service-role key is used by browser code.

## Security review and RLS inventory

The current database inventory was queried from PostgreSQL `pg_policies`. RLS is enabled on all 12 public application tables. All `*_public_read` policies intentionally allow anonymous/authenticated reads for portfolio data; every `*_admin_write` policy is scoped to authenticated requests whose JWT email is `mdshahariyar8@gmail.com`.

**Public read policies (11):** `cp_settings_public_read`, `cp_topics_public_read`, `heatmap_days_public_read`, `profile_public_read`, `projects_public_read`, `research_public_read`, `research_metrics_public_read`, `site_settings_public_read`, `skills_public_read`, `teaching_public_read`, `think_cards_public_read`.

**Admin write policies (11):** `cp_settings_admin_write`, `cp_topics_admin_write`, `heatmap_days_admin_write`, `profile_admin_write`, `projects_admin_write`, `research_admin_write`, `research_metrics_admin_write`, `site_settings_admin_write`, `skills_admin_write`, `teaching_admin_write`, `think_cards_admin_write`.

**Messages (private; 3 policies):** `messages_admin_read` (SELECT), `messages_admin_update` (UPDATE), and `messages_admin_delete` (DELETE), each restricted to the authenticated approved admin. There is no INSERT policy. INSERT grants have been revoked from `anon` and `authenticated`; `anon` has no SELECT grant. The current app has no public message-submission form.

**Storage (`storage.objects`; 4 policies):** `portfolio_assets_public_read` allows SELECT only for bucket `portfolio-assets`; `portfolio_assets_admin_insert`, `portfolio_assets_admin_update`, and `portfolio_assets_admin_delete` allow writes only for that bucket and the approved authenticated email.

### Message access test cases

PostgreSQL's live grants/policies were checked directly. These are the expected outcomes, not merely UI restrictions:

| Caller | SELECT `public.messages` | INSERT | UPDATE / DELETE |
| --- | --- | --- | --- |
| Logged out (`anon`) | Denied: no SELECT grant | Denied: INSERT grant revoked | Denied: no grants/policies |
| Signed-in non-admin | Denied by RLS | Denied: no INSERT grant/policy | Denied by RLS |
| Approved admin | Allowed | Denied: no INSERT grant/policy | Allowed by email-scoped policies |

Useful verification expressions in the Supabase SQL Editor: `has_table_privilege('anon', 'public.messages', 'SELECT')` and `has_table_privilege('anon', 'public.messages', 'INSERT')` must both be `false`; `pg_policies` must show only the three `messages_admin_*` policies. An anonymous attempt to select/insert is denied by SQL privileges before message data can be read or created.

## Rendering and availability

- Public text and admin content are rendered as React text nodes, so React escapes markup characters. No user content is fed to `dangerouslySetInnerHTML`.
- Dynamic public links are parsed and restricted to absolute `http:`/`https:` URLs. The accent color is limited to a six-digit hex value before styling.
- `useContent()` initializes with `defaultContent`; on query/network failure it keeps/resets to those defaults and ends its loading state, so the public page remains renderable without Supabase.
- Editors write directly to Supabase; the public hook loads those rows and listens for Postgres Changes to update an already-open page.

## Viva questions and answers

1. **Why is the Supabase publishable key safe in a browser app?**  
   It identifies the project but does not bypass authorization. RLS policies and database grants control every request; service-role keys bypass RLS and must never be shipped to a browser.
2. **How is administrator access enforced?**  
   The UI checks the signed-in email for usability, while the database independently verifies the signed JWT email claim in RLS policies. The database is the security boundary.
3. **How can the public read portfolio data but not messages?**  
   Public content tables grant anonymous SELECT with read policies. `messages` has no anonymous SELECT/INSERT grants or policies; only the approved authenticated admin can read, update, or delete it.
4. **What happens when Supabase is unavailable?**  
   `useContent()` starts from bundled `defaultContent`. Failed queries or network requests are caught and the app continues rendering those defaults rather than blocking the portfolio.
5. **How do edits appear without code changes?**  
   Admin forms validate and write content rows in Supabase. The public app fetches the rows and subscribes to Postgres Changes, so updates flow into React state and the rendered site.
