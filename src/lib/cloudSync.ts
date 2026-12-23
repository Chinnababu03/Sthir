import { createEmptyState } from '@/data/sampleData'
import type { SanctuaryState } from '@/types'
import { getSupabaseClient } from './supabase'
import { isNewerSchemaVersion, SCHEMA_VERSION, validateSanctuaryState } from './validation'

export interface SyncResult<T = void> {
  ok: boolean
  data?: T
  error?: string
  newerSchema?: boolean
}

/**
 * Ensures the signed-in Clerk user has a profile row matching their JWT `sub` claim.
 * Avoids SECURITY DEFINER triggers and relies strictly on RLS.
 */
export async function ensureProfile(userId: string, state: SanctuaryState): Promise<SyncResult> {
  const client = getSupabaseClient()
  if (!client) return { ok: false, error: 'Database is not configured.' }
  if (!userId) return { ok: false, error: 'Sign in first to sync to the cloud.' }

  const { error } = await client.from('profiles').upsert(
    {
      id: userId,
      display_name: state.settings.name.slice(0, 40),
      locale: 'en-IN',
      currency: 'INR',
      sky_mode: state.settings.skyMode,
      accent: state.settings.accent,
      sound_enabled: state.settings.soundEnabled,
      daily_intention: state.settings.dailyIntention.slice(0, 140),
      xp: state.xp,
      daily_xp: state.dailyXp,
      hydration_target: state.hydrationTarget,
      savings_target_inr: state.savingsTarget,
      no_spend_streak: state.noSpendStreak,
    },
    { onConflict: 'id' },
  )

  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

/** Pushes the current validated SanctuaryState to `sanctuary.sanctuary_snapshots`. */
export async function pushSnapshotToCloud(
  state: SanctuaryState,
  userId?: string,
): Promise<SyncResult<string>> {
  const client = getSupabaseClient()
  if (!client) return { ok: false, error: 'Database is not configured.' }
  if (!userId) return { ok: false, error: 'Sign in first to sync to the cloud.' }

  const profileRes = await ensureProfile(userId, state)
  if (!profileRes.ok) return { ok: false, error: profileRes.error }

  const { data, error } = await client
    .from('sanctuary_snapshots')
    .upsert(
      {
        user_id: userId,
        schema_version: SCHEMA_VERSION,
        state,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    )
    .select('updated_at')
    .single()

  if (error) return { ok: false, error: error.message }
  return { ok: true, data: data?.updated_at }
}

/**
 * Pulls and schema-validates the signed-in Clerk user's snapshot from Supabase.
 * Refuses to downgrade snapshots authored by a newer app schema version.
 */
export async function pullSnapshotFromCloud(
  userId?: string,
): Promise<SyncResult<{ state: SanctuaryState; updatedAt: string } | null>> {
  const client = getSupabaseClient()
  if (!client) return { ok: false, error: 'Database is not configured.' }
  if (!userId) return { ok: false, error: 'Sign in first to restore from the cloud.' }

  const { data, error } = await client
    .from('sanctuary_snapshots')
    .select('state, updated_at, schema_version')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) return { ok: false, error: error.message }
  if (!data) return { ok: true, data: null }

  if (data.schema_version > SCHEMA_VERSION || isNewerSchemaVersion(data.state)) {
    return {
      ok: false,
      newerSchema: true,
      error: 'A newer version of Sthir saved your cloud data. Refresh the page before syncing.',
    }
  }

  const validated = validateSanctuaryState(data.state, createEmptyState())
  if (!validated) return { ok: false, error: 'Cloud snapshot failed validation.' }

  return { ok: true, data: { state: validated, updatedAt: data.updated_at } }
}
