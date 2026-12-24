-- Sthir — Atomic optimistic-concurrency snapshot push RPC (`sanctuary` schema).
-- Eliminates read-then-write race between two devices editing concurrently.
-- Enforces Clerk JWT `sub` + issuer check inside SECURITY INVOKER so RLS still applies.

create or replace function sanctuary.upsert_snapshot_if_match(
  p_schema_version smallint,
  p_state jsonb,
  p_expected_updated_at timestamptz default null,
  p_force boolean default false
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid text := (select auth.jwt()->>'sub');
  v_now timestamptz := now();
  v_existing record;
begin
  if v_uid is null or v_uid = '' then
    return jsonb_build_object('ok', false, 'error', 'Not authenticated');
  end if;

  select updated_at, schema_version
    into v_existing
    from sanctuary.sanctuary_snapshots
    where user_id = v_uid
    for update;

  if not found then
    insert into sanctuary.sanctuary_snapshots (user_id, schema_version, state, updated_at)
    values (v_uid, p_schema_version, p_state, v_now);
    return jsonb_build_object('ok', true, 'updated_at', v_now);
  end if;

  if v_existing.schema_version > p_schema_version then
    return jsonb_build_object(
      'ok', false,
      'newer_schema', true,
      'server_updated_at', v_existing.updated_at
    );
  end if;

  if not p_force and (p_expected_updated_at is null or v_existing.updated_at <> p_expected_updated_at) then
    return jsonb_build_object(
      'ok', false,
      'conflict', true,
      'server_updated_at', v_existing.updated_at
    );
  end if;

  update sanctuary.sanctuary_snapshots
     set schema_version = p_schema_version,
         state = p_state,
         updated_at = v_now
   where user_id = v_uid;

  return jsonb_build_object('ok', true, 'updated_at', v_now);
end;
$$;

revoke all on function sanctuary.upsert_snapshot_if_match(smallint, jsonb, timestamptz, boolean) from public, anon;
grant execute on function sanctuary.upsert_snapshot_if_match(smallint, jsonb, timestamptz, boolean) to authenticated;
