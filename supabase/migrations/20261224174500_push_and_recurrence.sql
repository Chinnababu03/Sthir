-- Sthir — Web Push subscriptions + medicine dosing/refill columns (`sanctuary` schema).
-- Strict RLS matching Clerk Third-Party Auth (`text` user_id + AS RESTRICTIVE issuer check).

-- 1. Medicine dosing & refill tracking columns on sanctuary.skin_hair_products
alter table sanctuary.skin_hair_products
  add column if not exists schedule_time text,
  add column if not exists dose_per_day smallint check (dose_per_day is null or dose_per_day between 1 and 12),
  add column if not exists stock_count smallint check (stock_count is null or stock_count between 0 and 1000),
  add column if not exists refill_threshold smallint check (refill_threshold is null or refill_threshold between 1 and 200),
  add column if not exists dose_log jsonb not null default '{}'::jsonb;

-- 2. Web Push subscriptions table (endpoint -> browser keys)
create table if not exists sanctuary.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  endpoint text not null unique check (endpoint ~* '^https://'),
  p256dh text not null check (char_length(p256dh) between 16 and 256),
  auth text not null check (char_length(auth) between 8 and 128),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_push_subscriptions_user on sanctuary.push_subscriptions(user_id);

drop trigger if exists trg_push_subscriptions_updated_at on sanctuary.push_subscriptions;
create trigger trg_push_subscriptions_updated_at before update on sanctuary.push_subscriptions
  for each row execute function sanctuary.set_updated_at();

revoke all on table sanctuary.push_subscriptions from anon;
grant select, insert, update, delete on table sanctuary.push_subscriptions to authenticated;
alter table sanctuary.push_subscriptions enable row level security;

drop policy if exists "push_subscriptions_select_own" on sanctuary.push_subscriptions;
drop policy if exists "push_subscriptions_insert_own" on sanctuary.push_subscriptions;
drop policy if exists "push_subscriptions_update_own" on sanctuary.push_subscriptions;
drop policy if exists "push_subscriptions_delete_own" on sanctuary.push_subscriptions;
drop policy if exists "push_subscriptions_restrict_clerk_issuer" on sanctuary.push_subscriptions;

create policy "push_subscriptions_select_own" on sanctuary.push_subscriptions
  for select to authenticated using ((select auth.jwt()->>'sub') = user_id);
create policy "push_subscriptions_insert_own" on sanctuary.push_subscriptions
  for insert to authenticated with check ((select auth.jwt()->>'sub') = user_id);
create policy "push_subscriptions_update_own" on sanctuary.push_subscriptions
  for update to authenticated
  using ((select auth.jwt()->>'sub') = user_id)
  with check ((select auth.jwt()->>'sub') = user_id);
create policy "push_subscriptions_delete_own" on sanctuary.push_subscriptions
  for delete to authenticated using ((select auth.jwt()->>'sub') = user_id);
create policy "push_subscriptions_restrict_clerk_issuer" on sanctuary.push_subscriptions
  as restrictive for all to authenticated
  using ((select auth.jwt()->>'iss') = 'https://enjoyed-mink-8728.clerk.accounts.dev')
  with check ((select auth.jwt()->>'iss') = 'https://enjoyed-mink-8728.clerk.accounts.dev');
