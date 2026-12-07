# Security notes

- Public roles have explicit read-only grants to the active catalogue, approved public view and selected price snapshot columns. Reports, roles, audit rows and rate-limit rows are not granted to browser roles.
- RLS is enabled for every application table. The service secret is read only by server code. Admin and cron routes verify the current session/role or a timing-safe bearer secret before using it.
- Report and price requests use Zod validation and a Postgres-backed fixed-window limit. Public reports require an authenticated account and server-verified Cloudflare Turnstile response.
- Receipt upload is optional, limited to 4 MiB at the application boundary, sniffed by file signature, decoded/re-encoded as JPEG to remove metadata, renamed randomly and written to a private bucket. Admin receipt URLs expire after 60 seconds.
- Security headers and a restrictive Content Security Policy are set in `next.config.ts`. Review CSP after changing auth, image or challenge providers.
- Moderation and official fare imports are audit-logged. New reports do not affect public prices before approval.

## Operational limits to resolve before public launch

- Free database service projects may pause and lack automatic backup retention. Configure and rehearse off-site database exports and receipt retention before collecting real user data.
- Configure a transactional email provider and Turnstile keys; the application does not bundle an email or CAPTCHA service account.
- Rate limits use the reverse-proxy client IP headers. Confirm trusted proxy behavior in the selected hosting environment and add monitoring for abuse and failed scheduled jobs.
- This application provides a technical privacy notice, not a legal review. Add a monitored contact, publish a retention/deletion schedule, and review applicable Indian privacy obligations before public launch.
- Pin GitHub Actions to reviewed commit SHAs before using this workflow for a sensitive production repository. Dependency audit and Gitleaks are defense-in-depth, not a security certification.
