interface AssetsFetcher {
  fetch(request: Request): Promise<Response>
}

interface Env {
  ASSETS: AssetsFetcher
  SUPABASE_URL?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
  VAPID_PUBLIC_KEY?: string
  VAPID_PRIVATE_KEY?: string
  VAPID_SUBJECT?: string
}

interface PushSubscriptionRow {
  user_id: string
  endpoint: string
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!)
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

function base64UrlDecode(str: string): Uint8Array {
  const padded = str + '='.repeat((4 - (str.length % 4)) % 4)
  const binary = atob(padded.replaceAll('-', '+').replaceAll('_', '/'))
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i)
  }
  return out
}

/** Builds an ES256 VAPID Authorization JWT using native Web Crypto (no Node polyfills). */
async function buildVapidAuthHeader(
  audience: string,
  subject: string,
  publicKeyB64: string,
  privateKeyB64: string,
): Promise<string> {
  const pubRaw = base64UrlDecode(publicKeyB64)
  // Uncompressed P-256 public key is 65 bytes: 0x04 || x (32) || y (32)
  const x = base64UrlEncode(pubRaw.slice(1, 33))
  const y = base64UrlEncode(pubRaw.slice(33, 65))

  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x, y, d: privateKeyB64 },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  )

  const enc = new TextEncoder()
  const header = base64UrlEncode(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600
  const payload = base64UrlEncode(enc.encode(JSON.stringify({ aud: audience, exp, sub: subject })))
  const unsigned = `${header}.${payload}`
  const sig = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    enc.encode(unsigned),
  )
  const jwt = `${unsigned}.${base64UrlEncode(new Uint8Array(sig))}`
  return `vapid t=${jwt}, k=${publicKeyB64}`
}

async function runMorningPushDigest(env: Env): Promise<void> {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = env
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    return
  }

  const headers = {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    'Accept-Profile': 'sanctuary',
    'Content-Profile': 'sanctuary',
  }

  const res = await fetch(`${SUPABASE_URL}/rest/v1/push_subscriptions?select=user_id,endpoint`, {
    headers,
  })
  if (!res.ok) return

  const subs = (await res.json()) as PushSubscriptionRow[]
  const subject = env.VAPID_SUBJECT || 'mailto:noreply@sanctuary.charan-org.workers.dev'

  for (const sub of subs) {
    if (!sub.endpoint.startsWith('https://')) continue
    try {
      const origin = new URL(sub.endpoint).origin
      const authHeader = await buildVapidAuthHeader(
        origin,
        subject,
        VAPID_PUBLIC_KEY,
        VAPID_PRIVATE_KEY,
      )
      const pushRes = await fetch(sub.endpoint, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          TTL: '43200',
          'Content-Length': '0',
        },
      })
      // Prune expired or unsubscribed endpoints automatically
      if (pushRes.status === 404 || pushRes.status === 410) {
        await fetch(
          `${SUPABASE_URL}/rest/v1/push_subscriptions?endpoint=eq.${encodeURIComponent(sub.endpoint)}`,
          { method: 'DELETE', headers },
        )
      }
    } catch {
      // Continue processing remaining subscribers
    }
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return env.ASSETS.fetch(request)
  },

  scheduled(_controller: unknown, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }): void {
    ctx.waitUntil(runMorningPushDigest(env))
  },
}
