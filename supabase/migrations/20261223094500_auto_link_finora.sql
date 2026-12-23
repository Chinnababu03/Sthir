-- Automatic verified-email linking between Clerk (Sthir) and Supabase Auth (Finora).
-- Never modifies Finora's `public` schema and never trusts client-supplied emails or IDs.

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
  -- Strict Clerk JWT identity & issuer check (never accepts client-passed user ID or email)
  if v_sub is null or v_iss is distinct from 'https://enjoyed-mink-8728.clerk.accounts.dev' then
    return jsonb_build_object('linked', false, 'status', 'unauthorized');
  end if;

  -- Fast path: already linked
  select fl.finora_user_id
    into v_existing
    from sanctuary.finora_links fl
   where fl.clerk_user_id = v_sub;

  if v_existing is not null then
    return jsonb_build_object('linked', true, 'status', 'already_linked');
  end if;

  -- Require cryptographically verified email from Clerk (Google OAuth or email verification code)
  if v_email is null or v_verified_raw not in ('true', '1') then
    return jsonb_build_object('linked', false, 'status', 'email_unverified');
  end if;

  -- Match ONLY confirmed Finora accounts (never unconfirmed signups)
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

  -- Strict 1:1 non-overwriting insert (never steals an existing link)
  insert into sanctuary.finora_links (clerk_user_id, finora_user_id)
  values (v_sub, v_finora_uid)
  on conflict do nothing;

  select fl.finora_user_id
    into v_existing
    from sanctuary.finora_links fl
   where fl.clerk_user_id = v_sub;

  if v_existing is not null then
    return jsonb_build_object('linked', true, 'status', 'linked');
  end if;

  return jsonb_build_object('linked', false, 'status', 'conflict');
end;
$$;

revoke all on function sanctuary.auto_link_finora_by_email() from public, anon;
grant execute on function sanctuary.auto_link_finora_by_email() to authenticated;
