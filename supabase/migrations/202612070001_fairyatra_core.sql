create extension if not exists pgcrypto with schema extensions;

create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.places(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  place_type text not null check (place_type in ('country','state','destination','locality','neighbourhood')),
  country_code char(2) not null default 'IN',
  state_name text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((place_type = 'country' and parent_id is null) or place_type <> 'country')
);
create index if not exists places_parent_active_idx on public.places(parent_id, is_active);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug in ('stay','travel','food')),
  name_en text not null,
  name_ta text not null,
  freshness_days integer not null default 90 check (freshness_days between 1 and 730),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 140),
  name_ta text,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  item_type text not null default 'service',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(category_id, slug), unique(category_id, name)
);
create index if not exists items_category_active_idx on public.items(category_id, is_active, name);

create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  source_type text not null check (source_type in ('official','verified_business','community','sample')),
  name text not null check (length(trim(name)) between 1 and 180),
  url text,
  published_at date,
  effective_from date,
  effective_until date,
  details text,
  created_at timestamptz not null default now(),
  check (url is null or url ~ '^https?://')
);

create table if not exists public.price_reports (
  id uuid primary key default gen_random_uuid(),
  contributor_id uuid references auth.users(id) on delete set null,
  place_id uuid not null references public.places(id) on delete restrict,
  locality_id uuid references public.places(id) on delete set null,
  locality_label text check (locality_label is null or length(locality_label) <= 120),
  category_id uuid not null references public.categories(id) on delete restrict,
  item_id uuid not null references public.items(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0 and amount <= 10000000),
  currency char(3) not null default 'INR' check (currency = 'INR'),
  unit_label text not null check (length(trim(unit_label)) between 1 and 50),
  observed_on date not null check (observed_on <= current_date and observed_on >= date '2000-01-01'),
  conditions jsonb not null default '{}'::jsonb check (jsonb_typeof(conditions) = 'object'),
  comparison_key text not null check (length(trim(comparison_key)) between 1 and 500),
  description text check (description is null or length(description) <= 1000),
  receipt_path text,
  source_id uuid references public.sources(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  moderation_reason text check (moderation_reason is null or length(moderation_reason) <= 1000),
  duplicate_of uuid references public.price_reports(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (locality_id is null or locality_id <> place_id)
);
create index if not exists price_reports_compare_idx on public.price_reports(place_id, category_id, item_id, comparison_key, status, observed_on desc);
create index if not exists price_reports_contributor_idx on public.price_reports(contributor_id, created_at desc);
create index if not exists price_reports_pending_idx on public.price_reports(created_at) where status = 'pending';

create table if not exists public.price_snapshots (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  item_id uuid not null references public.items(id) on delete cascade,
  unit_label text not null,
  comparison_key text not null,
  p25 numeric(12,2),
  p50 numeric(12,2),
  p75 numeric(12,2),
  unique_contributors integer not null default 0 check (unique_contributors >= 0),
  report_count integer not null default 0 check (report_count >= unique_contributors),
  source_report_ids uuid[] not null default '{}',
  calculated_at timestamptz not null default now(),
  last_observed_on date,
  window_start date not null,
  window_end date not null,
  freshness_status text not null default 'current' check (freshness_status in ('current','stale','insufficient')),
  unique(place_id, category_id, item_id, unit_label, comparison_key),
  check ((p25 is null and p50 is null and p75 is null) or (p25 is not null and p50 is not null and p75 is not null and p25 <= p50 and p50 <= p75))
);
create index if not exists price_snapshots_public_idx on public.price_snapshots(place_id, category_id, calculated_at desc) where unique_contributors >= 5;

create table if not exists public.official_prices (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.sources(id) on delete restrict,
  place_id uuid not null references public.places(id) on delete restrict,
  category_id uuid not null references public.categories(id) on delete restrict,
  item_id uuid not null references public.items(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0 and amount <= 10000000),
  currency char(3) not null check (currency = 'INR'),
  unit_label text not null,
  effective_date date not null,
  imported_at timestamptz not null default now(),
  unique(source_id, place_id, item_id, effective_date, unit_label)
);
create index if not exists official_prices_lookup_idx on public.official_prices(place_id, category_id, item_id, effective_date desc);

create table if not exists public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','moderator')),
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key(user_id, role)
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (length(trim(action)) between 1 and 100),
  target_table text not null,
  target_id text not null,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_created_idx on public.audit_logs(created_at desc);
create index if not exists audit_logs_actor_idx on public.audit_logs(actor_id, created_at desc);

create table if not exists public.rate_limits (
  bucket_key text primary key,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count >= 0),
  updated_at timestamptz not null default now()
);

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists places_touch_updated_at on public.places;
create trigger places_touch_updated_at before update on public.places for each row execute function public.touch_updated_at();
drop trigger if exists reports_touch_updated_at on public.price_reports;
create trigger reports_touch_updated_at before update on public.price_reports for each row execute function public.touch_updated_at();

create or replace function public.consume_rate_limit(p_bucket_key text, p_window_seconds integer, p_max_requests integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  insert into public.rate_limits(bucket_key, window_started_at, request_count, updated_at)
  values (p_bucket_key, now(), 1, now())
  on conflict (bucket_key) do update set
    window_started_at = case when public.rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= now() then now() else public.rate_limits.window_started_at end,
    request_count = case when public.rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= now() then 1 else public.rate_limits.request_count + 1 end,
    updated_at = now()
  returning request_count into v_count;
  return v_count <= p_max_requests;
end;
$$;
revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;

create or replace function public.recalculate_price_snapshot(p_place_id uuid, p_category_id uuid, p_item_id uuid, p_unit_label text, p_comparison_key text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_days integer;
  v_start date;
  v_contributors integer;
  v_reports integer;
  v_p25 numeric(12,2);
  v_p50 numeric(12,2);
  v_p75 numeric(12,2);
  v_last_observed date;
  v_ids uuid[];
  v_snapshot_id uuid;
begin
  select freshness_days into v_days from public.categories where id = p_category_id and is_active;
  if v_days is null then raise exception 'Unknown or inactive category'; end if;
  v_start := current_date - v_days;
  select count(distinct contributor_id), count(*),
         percentile_cont(0.25) within group (order by amount)::numeric(12,2),
         percentile_cont(0.50) within group (order by amount)::numeric(12,2),
         percentile_cont(0.75) within group (order by amount)::numeric(12,2),
         coalesce(array_agg(id order by observed_on desc, created_at desc), '{}'),
         max(observed_on)
    into v_contributors, v_reports, v_p25, v_p50, v_p75, v_ids, v_last_observed
    from public.price_reports
   where place_id = p_place_id and category_id = p_category_id and item_id = p_item_id
     and unit_label = p_unit_label and comparison_key = p_comparison_key
     and status = 'approved' and observed_on between v_start and current_date;
  insert into public.price_snapshots(place_id, category_id, item_id, unit_label, comparison_key,
    p25, p50, p75, unique_contributors, report_count, source_report_ids,
    calculated_at, last_observed_on, window_start, window_end, freshness_status)
  values (p_place_id, p_category_id, p_item_id, p_unit_label, p_comparison_key,
    case when v_contributors >= 5 then v_p25 end,
    case when v_contributors >= 5 then v_p50 end,
    case when v_contributors >= 5 then v_p75 end,
    v_contributors, v_reports, v_ids, now(), v_last_observed, v_start, current_date,
    case when v_contributors >= 5 then 'current' else 'insufficient' end)
  on conflict (place_id, category_id, item_id, unit_label, comparison_key) do update set
    p25 = excluded.p25, p50 = excluded.p50, p75 = excluded.p75,
    unique_contributors = excluded.unique_contributors, report_count = excluded.report_count,
    source_report_ids = excluded.source_report_ids, calculated_at = excluded.calculated_at,
    last_observed_on = excluded.last_observed_on,
    window_start = excluded.window_start, window_end = excluded.window_end,
    freshness_status = excluded.freshness_status
  returning id into v_snapshot_id;
  return v_snapshot_id;
end;
$$;
revoke all on function public.recalculate_price_snapshot(uuid, uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.recalculate_price_snapshot(uuid, uuid, uuid, text, text) to service_role;

create or replace function public.moderate_price_report(p_report_id uuid, p_actor_id uuid, p_decision text, p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare r public.price_reports%rowtype; v_snapshot uuid;
begin
  if p_decision not in ('approved','rejected') then raise exception 'Invalid moderation decision'; end if;
  if p_decision = 'rejected' and coalesce(length(trim(p_reason)), 0) < 3 then raise exception 'A rejection reason is required'; end if;
  if not exists(select 1 from public.user_roles where user_id = p_actor_id and role in ('admin','moderator')) then raise exception 'Not authorised'; end if;
  select * into r from public.price_reports where id = p_report_id for update;
  if not found or r.status <> 'pending' then raise exception 'Report is not pending'; end if;
  update public.price_reports set status = p_decision, reviewed_by = p_actor_id, reviewed_at = now(), moderation_reason = nullif(trim(p_reason), '') where id = p_report_id;
  if p_decision = 'approved' then
    v_snapshot := public.recalculate_price_snapshot(r.place_id, r.category_id, r.item_id, r.unit_label, r.comparison_key);
  end if;
  insert into public.audit_logs(actor_id, action, target_table, target_id, reason, metadata)
  values (p_actor_id, 'price_report.' || p_decision, 'price_reports', p_report_id::text, nullif(trim(p_reason), ''), jsonb_build_object('snapshot_id', v_snapshot));
  return v_snapshot;
end;
$$;
revoke all on function public.moderate_price_report(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.moderate_price_report(uuid, uuid, text, text) to service_role;

create or replace function public.refresh_price_snapshots()
returns integer language plpgsql security definer set search_path = '' as $$
declare r record; v_count integer := 0;
begin
  for r in select distinct place_id, category_id, item_id, unit_label, comparison_key
             from public.price_reports where status = 'approved'
  loop
    perform public.recalculate_price_snapshot(r.place_id, r.category_id, r.item_id, r.unit_label, r.comparison_key);
    v_count := v_count + 1;
  end loop;
  update public.price_snapshots s set freshness_status = 'stale'
    from public.categories c where s.category_id = c.id and s.unique_contributors >= 5
      and s.calculated_at < now() - make_interval(days => c.freshness_days);
  delete from public.rate_limits where updated_at < now() - interval '1 day';
  insert into public.audit_logs(actor_id, action, target_table, target_id, metadata)
  values (null, 'snapshot.daily_refresh', 'price_snapshots', 'all', jsonb_build_object('groups_recalculated', v_count));
  return v_count;
end;
$$;
revoke all on function public.refresh_price_snapshots() from public, anon, authenticated;
grant execute on function public.refresh_price_snapshots() to service_role;

create or replace function public.refresh_after_contributor_anonymized()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.contributor_id is not null and new.contributor_id is null and old.status = 'approved' then
    perform public.recalculate_price_snapshot(old.place_id, old.category_id, old.item_id, old.unit_label, old.comparison_key);
  end if;
  return new;
end;
$$;
revoke all on function public.refresh_after_contributor_anonymized() from public, anon, authenticated;
create trigger refresh_snapshot_after_contributor_anonymized
after update of contributor_id on public.price_reports
for each row execute function public.refresh_after_contributor_anonymized();

alter table public.places enable row level security;
alter table public.categories enable row level security;
alter table public.items enable row level security;
alter table public.sources enable row level security;
alter table public.price_reports enable row level security;
alter table public.price_snapshots enable row level security;
alter table public.official_prices enable row level security;
alter table public.user_roles enable row level security;
alter table public.audit_logs enable row level security;
alter table public.rate_limits enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
grant select on public.places, public.categories, public.items to anon, authenticated;
create policy "active places are public" on public.places for select to anon, authenticated using (is_active);
create policy "active categories are public" on public.categories for select to anon, authenticated using (is_active);
create policy "active items are public" on public.items for select to anon, authenticated using (is_active);
create policy "published snapshot columns only" on public.price_snapshots for select to anon, authenticated using (
  unique_contributors >= 5 and freshness_status = 'current'
  and last_observed_on >= current_date - (select c.freshness_days from public.categories c where c.id = price_snapshots.category_id and c.is_active)
);
grant select (id, place_id, category_id, item_id, unit_label, comparison_key, p25, p50, p75, unique_contributors, calculated_at, last_observed_on, freshness_status) on public.price_snapshots to anon, authenticated;
grant select on public.sources to anon, authenticated;
create policy "sources with published prices are visible" on public.sources for select to anon, authenticated using (source_type in ('official','verified_business'));
create or replace view public.public_price_snapshots with (security_invoker = true) as
select s.id, p.slug as place_slug, p.name as place_name, c.slug as category_slug,
       i.name as item_name, i.name_ta as item_name_ta, i.slug as item_slug, s.unit_label, s.comparison_key, s.p25, s.p50, s.p75,
       split_part(s.comparison_key, '|', 2) as comparison_conditions,
       s.unique_contributors, s.calculated_at, s.last_observed_on, s.freshness_status,
       'Approved community reports'::text as source_summary
  from public.price_snapshots s
  join public.places p on p.id = s.place_id
  join public.categories c on c.id = s.category_id
  join public.items i on i.id = s.item_id
 where s.unique_contributors >= 5 and s.freshness_status = 'current'
   and s.last_observed_on >= current_date - c.freshness_days
   and p.is_active and c.is_active and i.is_active;
grant select on public.public_price_snapshots to anon, authenticated;

revoke all on public.price_reports, public.user_roles, public.audit_logs, public.rate_limits from anon, authenticated;
revoke all on public.official_prices from anon, authenticated;
grant select on public.official_prices to anon, authenticated;
create policy "official prices are readable" on public.official_prices for select to anon, authenticated
  using (effective_date <= current_date and exists (
    select 1 from public.sources s
     where s.id = official_prices.source_id
       and s.source_type = 'official'
       and (s.effective_from is null or s.effective_from <= current_date)
       and (s.effective_until is null or s.effective_until >= current_date)
  ));

do $$ begin
  alter publication supabase_realtime add table public.price_snapshots;
exception when duplicate_object then null;
when undefined_object then null;
end $$;
