# FairYatra

FairYatra is a mobile-first travel price transparency app. It helps people compare approved, recent prices for accommodation, local transport and food. The first database destination is Ooty, Tamil Nadu. It contains **no demonstration prices**; before there is enough approved data, the interface says so.

## Stack

- Next.js App Router, React and strict TypeScript
- Tailwind CSS 4 and a small, local design system
- Supabase PostgreSQL, Auth, private Storage and targeted Realtime
- Zod request validation, Vitest unit tests and Playwright browser tests

## Local setup

Requirements: Node.js 24 LTS/current, npm, Git and Docker Desktop (or a Docker-compatible runtime) for Supabase local services.

```powershell
Copy-Item .env.example .env.local
npm.cmd ci
npx.cmd supabase start
npx.cmd supabase db reset
npm.cmd run dev
```

Open <http://localhost:3000>. The current development machine did not have Docker installed, so `supabase start`, migration execution and database policy tests have not been run here. Without Supabase and environment variables, the site renders its empty-data states; submission, authentication and price checks remain disabled.

## Supabase setup

1. Create a Supabase project and choose its Mumbai region (`ap-south-1`) for the India-first audience.
2. Copy the project URL and publishable key into `.env.local`; copy the secret key only to the server-only `SUPABASE_SECRET_KEY` entry.
3. Link the repository with `npx.cmd supabase link --project-ref YOUR_PROJECT_REF`.
4. Apply migrations and catalogue seeds with `npx.cmd supabase db push` (review migration changes first).
5. Configure Auth redirect URLs to include `http://localhost:3000/auth/callback` and the deployed callback URL. Configure an email provider suitable for public sign-in before launch.
6. Enable the private `receipts` bucket with its size and image MIME limits. The project configuration defines it as private.
7. Add the first administrator only after signing in. In the Supabase SQL editor, replace the email with the account you own:

```sql
insert into public.user_roles (user_id, role, granted_by)
select id, 'admin', id from auth.users where email = 'YOUR_EMAIL'
on conflict (user_id, role) do nothing;
```

The website does not provide a way for users to grant themselves a role. The service-role/secret key must never use a `NEXT_PUBLIC_` name or be sent to the browser.

## Environment variables

See `.env.example`. Turnstile site/secret keys and the cron secret are required before accepting public reports or running scheduled refreshes. Use separate local, preview and production values. Never commit `.env.local`.

## Checks

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test
npx.cmd supabase test db
npx.cmd playwright install chromium
npm.cmd run test:e2e
npm.cmd run build
npm.cmd run audit
```

See [testing](docs/TESTING.md), [deployment](docs/DEPLOYMENT.md), [data model](docs/DATA-MODEL.md), [security](docs/SECURITY.md) and [performance](docs/PERFORMANCE.md).

## Cost and launch notes

The application code uses no paid API. Supabase Free is suitable for development but can pause inactive projects and does not include automatic database backups. Export data regularly and decide on backups and uptime before production. Vercel Hobby is limited to personal, non-commercial use; confirm that your use fits the current terms before using it for a public service. No account, paid plan, domain, or deployment has been created by this project.

## Project structure

```text
src/app/              Next.js pages and Route Handlers
src/components/       Reusable responsive interface and forms
src/lib/               Database clients, validation, price logic, translations
supabase/migrations/   Versioned PostgreSQL schema, RLS and functions
supabase/seed.sql      Ooty and catalogue records only; no prices
tests/                 Vitest and Playwright suites
docs/                  Setup, data, testing, security and performance notes
```
