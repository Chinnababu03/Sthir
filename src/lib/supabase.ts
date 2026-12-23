import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/** Dedicated Postgres schema so Sanctuary never collides with `public` tables of other apps. */
export const SANCTUARY_DB_SCHEMA = 'sanctuary' as const

type AccessTokenProvider = () => Promise<string | null>

let accessTokenProvider: AccessTokenProvider | null = null
let cachedClient: SupabaseClient<Database, 'sanctuary'> | null = null

/** Registers Clerk's `session.getToken()` provider for Supabase Third-Party Auth. */
export function setSupabaseAccessTokenProvider(provider: AccessTokenProvider | null): void {
  accessTokenProvider = provider
}

/** Returns true when public Supabase env vars are configured for cloud sync. */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    supabaseUrl &&
      supabasePublishableKey &&
      supabaseUrl.startsWith('https://'),
  )
}

/**
 * Lazily returns a typed browser Supabase client scoped to the `sanctuary` schema
 * authenticated via Clerk Third-Party Auth session tokens (no Supabase Auth session).
 * Never pass a service_role/secret key to the frontend.
 */
export function getSupabaseClient(): SupabaseClient<Database, 'sanctuary'> | null {
  if (!isSupabaseConfigured() || !supabaseUrl || !supabasePublishableKey) {
    return null
  }
  if (!cachedClient) {
    cachedClient = createClient<Database, 'sanctuary'>(supabaseUrl, supabasePublishableKey, {
      db: {
        schema: SANCTUARY_DB_SCHEMA,
      },
      // Supabase natively verifies Clerk JWTs when configured as a Third-Party Auth provider.
      accessToken: async () => (accessTokenProvider ? accessTokenProvider() : null),
    })
  }
  return cachedClient
}
