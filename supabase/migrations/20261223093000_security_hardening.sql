-- Security Hardening Migration (Sthir — isolated `sanctuary` schema)
-- Never modifies Finora's `public` schema.

-- 1. Enforce 1 MB raw JSONB cap & sane schema_version range matching client MAX_IMPORT_BYTES.
alter table sanctuary.sanctuary_snapshots
  drop constraint if exists sanctuary_snapshots_state_size_chk,
  drop constraint if exists sanctuary_snapshots_schema_version_chk;

alter table sanctuary.sanctuary_snapshots
  add constraint sanctuary_snapshots_state_size_chk
    check (octet_length(state::text) <= 1048576),
  add constraint sanctuary_snapshots_schema_version_chk
    check (schema_version between 1 and 100);

-- 2. Restrict direct authenticated SELECT on finora_links (frontend only calls get_finora_kpis RPC).
revoke select on table sanctuary.finora_links from authenticated;

-- 3. Prevent duplicate 2:1 linking of one Finora profile to multiple Clerk users.
alter table sanctuary.finora_links
  drop constraint if exists finora_links_finora_user_id_key;

alter table sanctuary.finora_links
  add constraint finora_links_finora_user_id_key unique (finora_user_id);

-- 4. Belt-and-suspenders: explicitly revoke all privileges from public & anon on all sanctuary tables.
revoke all on all tables in schema sanctuary from public, anon;
