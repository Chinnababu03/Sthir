import { getSupabaseClient } from '@/lib/supabase'

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined

export function isWebPushConfigured(): boolean {
  return Boolean(
    typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      VAPID_PUBLIC_KEY &&
      VAPID_PUBLIC_KEY.length > 20,
  )
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replaceAll('-', '+').replaceAll('_', '/')
  const raw = window.atob(base64)
  const buffer = new ArrayBuffer(raw.length)
  const output = new Uint8Array(buffer)
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i)
  }
  return output
}

/**
 * Subscribes the current browser to Web Push via Service Worker + public VAPID key
 * and persists the subscription inside `sanctuary.push_subscriptions`.
 * Note: Background delivery when the app is closed requires a server sender
 * holding the private VAPID key (Supabase Edge Function or Cloudflare Cron Worker).
 */
export async function subscribeToWebPush(userId: string): Promise<{ ok: boolean; error?: string }> {
  if (!isWebPushConfigured()) {
    return { ok: false, error: 'Web Push public key (VITE_VAPID_PUBLIC_KEY) is not configured.' }
  }
  const client = getSupabaseClient()
  if (!client) return { ok: false, error: 'Cloud database is not configured.' }

  try {
    const reg = await navigator.serviceWorker.ready
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY!),
    })
    const json = sub.toJSON()
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      return { ok: false, error: 'Browser returned an incomplete push subscription.' }
    }
    const { error } = await client.from('push_subscriptions').upsert(
      {
        user_id: userId,
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
      },
      { onConflict: 'endpoint' },
    )
    if (error) return { ok: false, error: 'Could not save push subscription.' }
    return { ok: true }
  } catch {
    return { ok: false, error: 'Push permission denied or unsupported in this browser.' }
  }
}

export async function unsubscribeFromWebPush(): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
  try {
    const reg = await navigator.serviceWorker.ready
    const sub = await reg.pushManager.getSubscription()
    if (!sub) return
    const endpoint = sub.endpoint
    await sub.unsubscribe()
    const client = getSupabaseClient()
    if (client) {
      await client.from('push_subscriptions').delete().eq('endpoint', endpoint)
    }
  } catch {
    // Ignore unsubscribe errors
  }
}
