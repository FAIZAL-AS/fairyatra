# Performance plan and measurement record

The interface uses Next.js server-rendered pages, small client components for forms and selectors, a system-font stack and no remote hero imagery, maps or analytics scripts. Search and aggregate queries select only required columns, filter by indexed place/category, and limit results. Realtime is attached only on a destination-scoped browse page. Receipt processing is deferred until a signed-in user submits one.

The intended target is mobile LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 and TTFB ≤ 800 ms at the 75th percentile. These targets have **not been measured against a production deployment**. No latency or Lighthouse score is claimed. Measure a production build and deployment on an ordinary Indian mobile connection before making a speed claim.

Public ranges may be cached only after verifying cache invalidation against the selected Next.js version and database update path. In this implementation, authenticated/personal pages and API responses are not explicitly publicly cached. Realtime refreshes the selected place's page after snapshot changes.

Use the production build locally with `npm.cmd run build` and `npm.cmd start`. For browser lab checks, use Lighthouse or PageSpeed Insights on the deployed URL and save the report with date, device profile, network settings and deployment region. Compare cold load, repeat navigation, price check, browse and item detail. Measure database query duration in Supabase logs and watch free-tier egress/compute limits.
