begin;
select plan(7);

select ok(not has_table_privilege('anon', 'public.price_reports', 'select'), 'anonymous users cannot read reports');
select ok(not has_table_privilege('authenticated', 'public.price_reports', 'select'), 'signed-in users cannot read other reports directly');
select ok(not has_table_privilege('anon', 'public.user_roles', 'insert'), 'users cannot assign roles');
select ok(not has_table_privilege('authenticated', 'public.user_roles', 'insert'), 'authenticated users cannot assign roles');
select ok(has_table_privilege('anon', 'public.public_price_snapshots', 'select'), 'public aggregate view is readable');
select ok(has_column_privilege('anon', 'public.price_snapshots', 'p50', 'select'), 'published median has column-level access');
select ok(not has_column_privilege('anon', 'public.price_snapshots', 'source_report_ids', 'select'), 'private report provenance IDs are not readable');

select * from finish();
rollback;
