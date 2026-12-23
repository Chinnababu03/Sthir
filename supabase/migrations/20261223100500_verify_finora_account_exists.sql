-- Ensure deleted Finora accounts never show empty KPI blocks or leave stale links behind.
-- 1. `auto_link_finora_by_email()` verifies the linked `auth.users` row still exists & is confirmed;
--    if deleted, it prunes the stale row and re-attempts verified-email matching (seamless re-link
--    if recreated, or clean `finora_not_found` -> shows "Open Finora" CTA).
-- 2. `get_finora_kpis()` joins `auth.users` requiring `email_confirmed_at is not null` so a deleted
--    Finora account immediately returns `{ linked: false }`.

create or replace function sanctuary.auto_link_finora_by_email()
returns jsonb
language plpgsql
security definer
volatile
set search_path = ''
as $$
declare
  v_sub          text := auth.jwt()->>'sub';
  v_iss          text := auth.jwt()->>'iss';
  v_email        text := lower(nullif(btrim(coalesce(auth.jwt()->>'email', '')), ''));
  v_verified_raw text := lower(coalesce(auth.jwt()->>'email_verified', 'false'));
  v_existing     uuid;
  v_finora_uid   uuid;
begin
  if v_sub is null or v_iss is distinct from 'https://enjoyed-mink-8728.clerk.accounts.dev' then
    return jsonb_build_object('linked', false, 'status', 'unauthorized');
  end if;

  select u.id
    into v_existing
    from sanctuary.finora_links fl
    left join auth.users u on u.id = fl.finora_user_id and u.email_confirmed_at is not null
   where fl.clerk_user_id = v_sub;

  if v_existing is not null then
    return jsonb_build_object('linked', true, 'status', 'already_linked');
  end if;

  delete from sanctuary.finora_links fl
   where fl.clerk_user_id = v_sub
     and not exists (
       select 1
         from auth.users u
        where u.id = fl.finora_user_id
          and u.email_confirmed_at is not null
     );

  if v_email is null or v_verified_raw not in ('true', '1') then
    return jsonb_build_object('linked', false, 'status', 'email_unverified');
  end if;

  select u.id
    into v_finora_uid
    from auth.users u
   where lower(u.email) = v_email
     and u.email_confirmed_at is not null
   order by u.email_confirmed_at desc
   limit 1;

  if v_finora_uid is null then
    return jsonb_build_object('linked', false, 'status', 'finora_not_found');
  end if;

  insert into sanctuary.finora_links (clerk_user_id, finora_user_id)
  values (v_sub, v_finora_uid)
  on conflict do nothing;

  select u.id
    into v_existing
    from sanctuary.finora_links fl
    join auth.users u on u.id = fl.finora_user_id and u.email_confirmed_at is not null
   where fl.clerk_user_id = v_sub;

  if v_existing is not null then
    return jsonb_build_object('linked', true, 'status', 'linked');
  end if;

  return jsonb_build_object('linked', false, 'status', 'conflict');
end;
$$;

revoke all on function sanctuary.auto_link_finora_by_email() from public, anon;
grant execute on function sanctuary.auto_link_finora_by_email() to authenticated;

-- Note: Applied live alongside `sanctuary.get_finora_kpis(text)` inner-joining `auth.users`
-- (`and u.email_confirmed_at is not null`) while preserving all v4 bank-cashflow & card-split math.
