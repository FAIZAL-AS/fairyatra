# Testing guide

Run from the repository root:

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test
npx.cmd supabase start
npx.cmd supabase test db
npx.cmd playwright install chromium
npm.cmd run test:e2e
npm.cmd run build
npm.cmd audit
```

Vitest covers percentile interpolation, the five-contributor threshold, approval and recency filtering, price-check verdicts, comparison matching and CSV quoting. Supabase pgTAP assertions cover report/role access and the limited public price view. Playwright covers the homepage, honest empty-data state, price checker, English/Tamil rendering, sign-in gating and mobile navigation.

Database tests require the local Supabase stack and therefore a Docker-compatible runtime on this Windows setup. E2E tests use a local Next.js server without Supabase credentials; live report and admin flows need a separately configured development project and must be tested there.
