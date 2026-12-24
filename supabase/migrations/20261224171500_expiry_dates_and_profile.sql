-- Sthir — Add relational groceries & skin_hair_products tables with expiry_date
-- and optional profile metadata fields inside the isolated `sanctuary` schema.
-- Matches Clerk Third-Party Auth pattern (`text` user_id + AS RESTRICTIVE issuer check).

-- 1. Optional profile bio / location on sanctuary.profiles
alter table sanctuary.profiles
  add column if not exists bio text not null default '' check (char_length(bio) <= 160),
  add column if not exists location text not null default '' check (char_length(location) <= 80);

-- 2. Groceries & Pantry table with expiration date tracking
create table if not exists sanctuary.groceries (
  id text primary key,
  user_id text not null,
  label text not null check (char_length(label) between 1 and 80),
  quantity text check (quantity is null or char_length(quantity) <= 40),
  category text not null default 'Pantry & Staples'
    check (category in ('Vegetables & Fruits', 'Dairy & Fresh', 'Pantry & Staples', 'Household', 'Snacks')),
  checked boolean not null default false,
  in_pantry boolean not null default false,
  expiry_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_groceries_user_expiry
  on sanctuary.groceries(user_id, expiry_date)
  where expiry_date is not null and (in_pantry = true or checked = false);

-- 3. Skin, Hair, Supplement & Medicine products table with printed expiry + PAO tracking
create table if not exists sanctuary.skin_hair_products (
  id text primary key,
  user_id text not null,
  name text not null check (char_length(name) between 1 and 80),
  category text not null default 'Skincare' check (char_length(category) <= 40),
  note text check (note is null or char_length(note) <= 200),
  expiry_date date,
  opened_date date,
  pao_months smallint check (pao_months is null or pao_months between 1 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_skin_hair_products_user_expiry
  on sanctuary.skin_hair_products(user_id, expiry_date)
  where expiry_date is not null;

-- updated_at triggers
drop trigger if exists trg_groceries_updated_at on sanctuary.groceries;
create trigger trg_groceries_updated_at before update on sanctuary.groceries
  for each row execute function sanctuary.set_updated_at();

drop trigger if exists trg_skin_hair_products_updated_at on sanctuary.skin_hair_products;
create trigger trg_skin_hair_products_updated_at before update on sanctuary.skin_hair_products
  for each row execute function sanctuary.set_updated_at();

-- Explicit least-privilege grants + strict RLS with Clerk issuer enforcement
do $$
declare
  tbl text;
begin
  foreach tbl in array array['groceries', 'skin_hair_products'] loop
    execute format('revoke all on table sanctuary.%I from anon', tbl);
    execute format('grant select, insert, update, delete on table sanctuary.%I to authenticated', tbl);
    execute format('alter table sanctuary.%I enable row level security', tbl);

    execute format('drop policy if exists %I on sanctuary.%I', tbl || '_select_own', tbl);
    execute format('drop policy if exists %I on sanctuary.%I', tbl || '_insert_own', tbl);
    execute format('drop policy if exists %I on sanctuary.%I', tbl || '_update_own', tbl);
    execute format('drop policy if exists %I on sanctuary.%I', tbl || '_delete_own', tbl);
    execute format('drop policy if exists %I on sanctuary.%I', tbl || '_restrict_clerk_issuer', tbl);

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
