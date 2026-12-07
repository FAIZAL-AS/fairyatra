# Data model and price method

## Records and relationships

- `places` is a configurable tree for country, state, destination, locality and neighbourhood. The seed adds India → Tamil Nadu → Ooty.
- `categories` holds the Stay, Travel and Food groups and category-specific freshness days.
- `items` defines comparable services within a category. No businesses or prices are seeded.
- `price_reports` stores a signed-in contributor's report, unit, observation date, conditions and pending/approved/rejected status. Optional receipt paths point only to private Storage objects.
- `price_snapshots` stores calculated percentiles, window dates, report IDs used, unique contributor count and freshness status.
- `sources` and `official_prices` keep published official fares separate from community report calculations.
- `user_roles` grants moderator/admin rights; `audit_logs` records moderation, imports and refresh runs.
- `rate_limits` stores hashed bucket identifiers and fixed-window counters for server-side limits.

All INR values use PostgreSQL `numeric(12,2)`. The server validates incoming values with Zod; database constraints independently reject invalid values.

## Comparison groups and percentiles

A group is keyed by place, category, item, exact unit and normalized comparison conditions. The unit and conditions are part of the key, so a per-night amount cannot mix with a per-person amount, and different route/distance or serving details stay separate. The report interface asks for those details; the price checker must submit matching text to find the same group.

Only approved reports inside the category's freshness window are used. PostgreSQL `percentile_cont` computes P25, P50 (median) and P75. A snapshot may be retained for moderation/diagnostics below threshold, but it has null prices and the public view excludes it. Public ranges require at least five distinct signed-in contributor IDs. This is an account-count threshold, not proof that five people are independent; moderation and rate limiting remain important.

When a moderator approves a report, `moderate_price_report` locks and changes the pending report, recalculates the corresponding group and writes the audit record in one PostgreSQL transaction. A rejected or already-reviewed report cannot pass the same transition twice. The daily refresh recalculates existing approved groups and refreshes stale state.

## Provenance and samples

The seed contains catalogue labels only. There are no fictional prices, businesses, sources or reports. Each community aggregate keeps the IDs of reports used. Official fares keep their source name, optional URL, published date and effective date in separate tables. Public aggregate pages identify their source as approved community reports.
