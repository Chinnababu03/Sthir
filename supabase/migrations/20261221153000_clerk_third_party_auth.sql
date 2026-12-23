-- Sanctuary — Clerk Third-Party Auth Migration (isolated `sanctuary` schema)
-- Why this migration is needed:
--   Clerk user IDs are text strings (e.g. `user_3Nmz...`), NOT Postgres UUIDs.
--   `auth.uid()` attempts to cast `sub` to uuid and fails on Clerk tokens.
--   Supabase recommends reading `(select auth.jwt()->>'sub')` directly and storing
--   `user_id` / `id` as `text`, plus an `AS RESTRICTIVE` issuer policy so Supabase Auth
--   tokens from other apps (like Finora) can never collide with Clerk subjects.
--
-- Before running in Supabase:
--   1. Add Clerk as a Third-Party Auth provider:
--      Dashboard -> Authentication -> Sign In / Providers -> Third-Party Auth -> Add Clerk
--      Domain: enjoyed-mink-8728.clerk.accounts.dev
--      (Replace with your Clerk production domain when you move to production.)
--   2. Run this migration in SQL Editor (or `npx supabase db push`).

-- Drop existing policies referencing auth.uid() before altering column types
drop policy if exists "profiles_select_own" on sanctuary.profiles;
drop policy if exists "profiles_insert_own" on sanctuary.profiles;
drop policy if exists "profiles_update_own" on sanctuary.profiles;
drop policy if exists "profiles_delete_own" on sanctuary.profiles;

drop policy if exists "snapshots_select_own" on sanctuary.sanctuary_snapshots;
drop policy if exists "snapshots_insert_own" on sanctuary.sanctuary_snapshots;
drop policy if exists "snapshots_update_own" on sanctuary.sanctuary_snapshots;
drop policy if exists "snapshots_delete_own" on sanctuary.sanctuary_snapshots;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'habits', 'habit_logs', 'daily_checkins', 'goals', 'books',
    'journal_entries', 'vision_items', 'finance_entries', 'activity_events'
  ] loop
    execute format('drop policy if exists %I on sanctuary.%I', tbl || '_select_own', tbl);
    execute format('drop policy if exists %I on sanctuary.%I', tbl || '_insert_own', tbl);
    execute format('drop policy if exists %I on sanctuary.%I', tbl || '_update_own', tbl);
    execute format('drop policy if exists %I on sanctuary.%I', tbl || '_delete_own', tbl);
  end loop;
end $$;

-- Drop auth.users foreign keys & switch user ID columns to text (for Clerk `sub`)
alter table sanctuary.profiles drop constraint if exists profiles_id_fkey;
alter table sanctuary.profiles alter column id type text using id::text;

alter table sanctuary.sanctuary_snapshots drop constraint if exists sanctuary_snapshots_user_id_fkey;
alter table sanctuary.sanctuary_snapshots alter column user_id type text using user_id::text;

do $$
declare
  tbl text;
  fk_name text;
begin
  foreach tbl in array array[
    'habits', 'habit_logs', 'daily_checkins', 'goals', 'books',
    'journal_entries', 'vision_items', 'finance_entries', 'activity_events'
  ] loop
    fk_name := tbl || '_user_id_fkey';
    execute format('alter table sanctuary.%I drop constraint if exists %I', tbl, fk_name);
    execute format('alter table sanctuary.%I alter column user_id type text using user_id::text', tbl);
  end loop;
end $$;

-- Recreate strict RLS policies using Clerk `sub` claim + restrictive issuer check
-- Update the issuer URL when moving to a custom Clerk production domain.
create policy "profiles_select_own" on sanctuary.profiles
  for select to authenticated using ((select auth.jwt()->>'sub') = id);
create policy "profiles_insert_own" on sanctuary.profiles
  for insert to authenticated with check ((select auth.jwt()->>'sub') = id);
create policy "profiles_update_own" on sanctuary.profiles
  for update to authenticated
  using ((select auth.jwt()->>'sub') = id)
  with check ((select auth.jwt()->>'sub') = id);
create policy "profiles_delete_own" on sanctuary.profiles
  for delete to authenticated using ((select auth.jwt()->>'sub') = id);

create policy "profiles_restrict_clerk_issuer" on sanctuary.profiles
  as restrictive for all to authenticated
  using ((select auth.jwt()->>'iss') = 'https://enjoyed-mink-8728.clerk.accounts.dev')
  with check ((select auth.jwt()->>'iss') = 'https://enjoyed-mink-8728.clerk.accounts.dev');

create policy "snapshots_select_own" on sanctuary.sanctuary_snapshots
  for select to authenticated using ((select auth.jwt()->>'sub') = user_id);
create policy "snapshots_insert_own" on sanctuary.sanctuary_snapshots
  for insert to authenticated with check ((select auth.jwt()->>'sub') = user_id);
create policy "snapshots_update_own" on sanctuary.sanctuary_snapshots
  for update to authenticated
  using ((select auth.jwt()->>'sub') = user_id)
  with check ((select auth.jwt()->>'sub') = user_id);
create policy "snapshots_delete_own" on sanctuary.sanctuary_snapshots
  for delete to authenticated using ((select auth.jwt()->>'sub') = user_id);

create policy "snapshots_restrict_clerk_issuer" on sanctuary.sanctuary_snapshots
  as restrictive for all to authenticated
  using ((select auth.jwt()->>'iss') = 'https://enjoyed-mink-8728.clerk.accounts.dev')
  with check ((select auth.jwt()->>'iss') = 'https://enjoyed-mink-8728.clerk.accounts.dev');

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'habits', 'habit_logs', 'daily_checkins', 'goals', 'books',
    'journal_entries', 'vision_items', 'finance_entries', 'activity_events'
  ] loop
    execute format(
      'create policy %I on sanctuary.%I for select to authenticated using ((select auth.jwt()->>''sub'') = user_id)',
      tbl || '_select_own', tbl
    );
    execute format(
      'create policy %I on sanctuary.%I for insert to authenticated with check ((select auth.jwt()->>''sub'') = user_id)',
      tbl || '_insert_own', tbl
    );
    execute format(
      'create policy %I on sanctuary.%I for update to authenticated using ((select auth.jwt()->>''sub'') = user_id) with check ((select auth.jwt()->>''sub'') = user_id)',
      tbl || '_update_own', tbl
    );
    execute format(
      'create policy %I on sanctuary.%I for delete to authenticated using ((select auth.jwt()->>''sub'') = user_id)',
      tbl || '_delete_own', tbl
    );
    execute format(
      'create policy %I on sanctuary.%I as restrictive for all to authenticated using ((select auth.jwt()->>''iss'') = ''https://enjoyed-mink-8728.clerk.accounts.dev'') with check ((select auth.jwt()->>''iss'') = ''https://enjoyed-mink-8728.clerk.accounts.dev'')',
      tbl || '_restrict_clerk_issuer', tbl
    );
  end loop;
end $$;
