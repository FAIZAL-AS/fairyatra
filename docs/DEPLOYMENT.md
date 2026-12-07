# Deployment checklist

## Environments

Keep local, preview and production Supabase projects and environment variables separate. Never reuse a development secret in production. Apply the same reviewed SQL migrations to each target. Review `supabase db diff` and `supabase db push --dry-run` output before production changes.

## Vercel

1. Connect the Git repository and select a Mumbai (`bom1`) function region to colocate compute with the Mumbai Supabase project.
2. Add `.env.example` values in Vercel for the correct environment. `SUPABASE_SECRET_KEY`, `TURNSTILE_SECRET_KEY` and `CRON_SECRET` are server-only secrets.
3. Add the production Auth callback URL and Turnstile hostname to their respective service settings.
4. Verify `/api/cron/refresh-prices` is scheduled once per day. Vercel Hobby execution is daily but only hour-precision; do not rely on exact execution time.
5. Keep the deployment preview-only until database policies, backups, reports, receipt deletion and restore procedures are verified.

Vercel Hobby is for personal/non-commercial use. Confirm plan suitability before using it for public or commercial FairYatra operations. No deployment or external account was created as part of this code change.

## Backups and restore

Supabase Free does not include managed daily backups. Before collecting real reports, schedule encrypted `supabase db dump` exports to storage outside the database, protect export keys, and rehearse restoring to a fresh project. Database dumps do not include Storage objects, so document and test a separate receipt-object export/retention plan. A paid backup plan is optional and requires explicit owner approval.

## Rollback

Use a new forward migration to correct schema/data. Do not run destructive SQL against production as a rollback shortcut. For application rollback, redeploy the previous reviewed commit and check database compatibility first. Keep schema changes additive until the older deployment is no longer needed.
