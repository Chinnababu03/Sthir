-- Sanctuary Life Planner — Isolated Postgres 17 Schema (`sanctuary`, INR / en-IN)
-- Zero tables or functions are created in `public`, so this migration can NEVER
-- collide with other apps (such as Finora) even if hosted on the same Supabase project.
--
-- Data API setup note:
--   If hosting on Supabase, add `sanctuary` to Dashboard -> Integrations -> Data API
--   -> Exposed schemas (or update `schemas = ["public", "sanctuary"]` in config.toml).
--
-- Security posture:
--   • Dedicated `sanctuary` schema; `anon` has zero usage or table privileges.
--   • RLS enabled on every table in `sanctuary`.
--   • Strict `TO authenticated` ownership policies using `(select auth.uid())`.
--   • Explicit `USING` and `WITH CHECK` on every UPDATE policy.
--   • Zero `SECURITY DEFINER` functions.
--   • No `user_metadata` claims used for authorization.

create schema if not exists sanctuary;

revoke all on schema sanctuary from anon;
revoke all on schema sanctuary from public;
grant usage on schema sanctuary to authenticated;

-- Shared updated_at trigger function (SECURITY INVOKER, locked search_path)
create or replace function sanctuary.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Profiles & user preferences (1:1 with auth.users)
create table if not exists sanctuary.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  locale text not null default 'en-IN' check (locale in ('en-IN')),
  currency text not null default 'INR' check (currency in ('INR')),
  sky_mode text not null default 'auto' check (sky_mode in ('auto', 'sunrise', 'midday', 'dusk')),
  accent text not null default 'sage' check (accent in ('sage', 'lavender', 'peach')),
  sound_enabled boolean not null default false,
  daily_intention text not null default 'Take a breath. Today is yours to shape, gently.'
    check (char_length(daily_intention) <= 140),
  xp integer not null default 0 check (xp >= 0),
  daily_xp integer not null default 0 check (daily_xp >= 0),
  hydration_target smallint not null default 8 check (hydration_target between 1 and 20),
  savings_target_inr numeric(12, 2) not null default 50000 check (savings_target_inr >= 1),
  no_spend_streak integer not null default 0 check (no_spend_streak >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Habits
create table if not exists sanctuary.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 60),
  icon text not null default 'sparkles',
  category text not null check (category in ('Body', 'Mind', 'Relationships', 'Growth', 'Finance')),
  streak integer not null default 0 check (streak >= 0),
  xp_reward smallint not null default 15 check (xp_reward between 1 and 200),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_habits_user on sanctuary.habits(user_id, sort_order);

-- 3. Habit completion logs (per habit per local date)
create table if not exists sanctuary.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references sanctuary.habits(id) on delete cascade,
  log_date date not null,
  completed boolean not null default true,
  created_at timestamptz not null default now(),
  unique (habit_id, log_date)
);
create index if not exists idx_habit_logs_user_date on sanctuary.habit_logs(user_id, log_date desc);

-- 4. Daily check-ins (hydration, mood, sleep, workout, meditation, skincare)
create table if not exists sanctuary.daily_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  hydration_glasses smallint not null default 0 check (hydration_glasses between 0 and 20),
  mood text check (mood in ('great', 'good', 'okay', 'low', 'rough')),
  sleep_hours numeric(4, 2) not null default 0 check (sleep_hours between 0 and 16),
  sleep_target_hours numeric(4, 2) not null default 8 check (sleep_target_hours between 4 and 12),
  workout_title text not null default 'Daily movement' check (char_length(workout_title) <= 80),
  workout_duration_minutes smallint not null default 30 check (workout_duration_minutes between 5 and 300),
  workout_completed_sets smallint not null default 0 check (workout_completed_sets >= 0),
  workout_total_sets smallint not null default 4 check (workout_total_sets between 1 and 20),
  meditation_completed boolean not null default false,
  meditation_minutes smallint not null default 10 check (meditation_minutes between 1 and 180),
  skincare_am_done boolean not null default false,
  skincare_pm_done boolean not null default false,
  daily_quest_bonus_claimed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);
create index if not exists idx_daily_checkins_user_date on sanctuary.daily_checkins(user_id, log_date desc);

-- 5. Goals
create table if not exists sanctuary.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  category text not null check (category in ('Body', 'Mind', 'Relationships', 'Growth', 'Finance')),
  progress smallint not null default 0 check (progress between 0 and 100),
  target_date date,
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_goals_user on sanctuary.goals(user_id, created_at desc);

-- 6. Books / Library
create table if not exists sanctuary.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  author text not null default 'Unknown Author' check (char_length(author) <= 100),
  cover_color text not null default '#9caf88' check (cover_color ~ '^#[0-9a-fA-F]{6}$'),
  current_page integer not null default 0 check (current_page >= 0),
  total_pages integer not null check (total_pages between 1 and 10000),
  completed boolean not null default false,
  is_active boolean not null default false,
  notes text check (notes is null or char_length(notes) <= 4000),
  minutes_today integer not null default 0 check (minutes_today between 0 and 1440),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (current_page <= total_pages)
);
create index if not exists idx_books_user on sanctuary.books(user_id, created_at desc);

-- 7. Journal entries
create table if not exists sanctuary.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  title text not null default 'Daily Reflection' check (char_length(title) <= 140),
  content text not null check (char_length(content) between 1 and 10000),
  mood text not null default 'okay' check (mood in ('great', 'good', 'okay', 'low', 'rough')),
  gratitude text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_journal_user_date on sanctuary.journal_entries(user_id, entry_date desc);

-- 8. Vision board items (strict https/http URL check)
create table if not exists sanctuary.vision_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 80),
  note text check (note is null or char_length(note) <= 400),
  color_from text not null default '#d3e0c4' check (color_from ~ '^#[0-9a-fA-F]{6}$'),
  color_to text not null default '#9caf88' check (color_to ~ '^#[0-9a-fA-F]{6}$'),
  image_url text check (image_url is null or image_url ~* '^https?://'),
  created_at timestamptz not null default now()
);
create index if not exists idx_vision_user on sanctuary.vision_items(user_id, created_at desc);

-- 9. Finance ledger (Indian Rupees — INR)
create table if not exists sanctuary.finance_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  label text not null check (char_length(label) between 1 and 100),
  amount_inr numeric(12, 2) not null check (amount_inr > 0 and amount_inr <= 100000000),
  kind text not null check (kind in ('expense', 'saving')),
  category text not null default 'General' check (char_length(category) <= 40),
  created_at timestamptz not null default now()
);
create index if not exists idx_finance_user_date on sanctuary.finance_entries(user_id, entry_date desc);

-- 10. Activity / XP timeline
create table if not exists sanctuary.activity_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null check (
    source in (
      'habit', 'hydration', 'workout', 'meditation', 'breathing',
      'reading', 'skincare', 'mood', 'goal', 'journal', 'finance', 'bonus'
    )
  ),
  label text not null check (char_length(label) <= 140),
  xp smallint not null check (xp between 0 and 500),
  created_at timestamptz not null default now()
);
create index if not exists idx_activity_user_created on sanctuary.activity_events(user_id, created_at desc);

-- 11. Full-state JSONB cloud sync snapshot (powers lightweight local-first sync)
create table if not exists sanctuary.sanctuary_snapshots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  schema_version smallint not null default 1 check (schema_version >= 1),
  state jsonb not null,
  updated_at timestamptz not null default now()
);

-- updated_at triggers
drop trigger if exists trg_profiles_updated_at on sanctuary.profiles;
create trigger trg_profiles_updated_at before update on sanctuary.profiles
  for each row execute function sanctuary.set_updated_at();

drop trigger if exists trg_habits_updated_at on sanctuary.habits;
create trigger trg_habits_updated_at before update on sanctuary.habits
  for each row execute function sanctuary.set_updated_at();

drop trigger if exists trg_daily_checkins_updated_at on sanctuary.daily_checkins;
create trigger trg_daily_checkins_updated_at before update on sanctuary.daily_checkins
  for each row execute function sanctuary.set_updated_at();

drop trigger if exists trg_goals_updated_at on sanctuary.goals;
create trigger trg_goals_updated_at before update on sanctuary.goals
  for each row execute function sanctuary.set_updated_at();

drop trigger if exists trg_books_updated_at on sanctuary.books;
create trigger trg_books_updated_at before update on sanctuary.books
  for each row execute function sanctuary.set_updated_at();

drop trigger if exists trg_journal_entries_updated_at on sanctuary.journal_entries;
create trigger trg_journal_entries_updated_at before update on sanctuary.journal_entries
  for each row execute function sanctuary.set_updated_at();

drop trigger if exists trg_sanctuary_snapshots_updated_at on sanctuary.sanctuary_snapshots;
create trigger trg_sanctuary_snapshots_updated_at before update on sanctuary.sanctuary_snapshots
  for each row execute function sanctuary.set_updated_at();

-- Explicit least-privilege table grants (no anon access to personal data)
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles',
    'habits',
    'habit_logs',
    'daily_checkins',
    'goals',
    'books',
    'journal_entries',
    'vision_items',
    'finance_entries',
    'activity_events',
    'sanctuary_snapshots'
  ] loop
    execute format('revoke all on table sanctuary.%I from anon', tbl);
    execute format('grant select, insert, update, delete on table sanctuary.%I to authenticated', tbl);
    execute format('alter table sanctuary.%I enable row level security', tbl);
  end loop;
end $$;

-- RLS Policies: profiles (keyed by id)
create policy "profiles_select_own" on sanctuary.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_own" on sanctuary.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on sanctuary.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "profiles_delete_own" on sanctuary.profiles
  for delete to authenticated using ((select auth.uid()) = id);

-- RLS Policies: sanctuary_snapshots (keyed by user_id)
create policy "snapshots_select_own" on sanctuary.sanctuary_snapshots
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "snapshots_insert_own" on sanctuary.sanctuary_snapshots
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "snapshots_update_own" on sanctuary.sanctuary_snapshots
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "snapshots_delete_own" on sanctuary.sanctuary_snapshots
  for delete to authenticated using ((select auth.uid()) = user_id);

-- RLS Policies: all user_id-owned domain tables
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'habits',
    'habit_logs',
    'daily_checkins',
    'goals',
    'books',
    'journal_entries',
    'vision_items',
    'finance_entries',
    'activity_events'
  ] loop
    execute format(
      'create policy %I on sanctuary.%I for select to authenticated using ((select auth.uid()) = user_id)',
      tbl || '_select_own', tbl
    );
    execute format(
      'create policy %I on sanctuary.%I for insert to authenticated with check ((select auth.uid()) = user_id)',
      tbl || '_insert_own', tbl
    );
    execute format(
      'create policy %I on sanctuary.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      tbl || '_update_own', tbl
    );
    execute format(
      'create policy %I on sanctuary.%I for delete to authenticated using ((select auth.uid()) = user_id)',
      tbl || '_delete_own', tbl
    );
  end loop;
end $$;
