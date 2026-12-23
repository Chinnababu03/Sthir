import { Check, Cloud, CloudDownload, CloudUpload, Download, LogIn, LogOut, Moon, RotateCcw, Sun, Upload } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { pullSnapshotFromCloud, pushSnapshotToCloud } from '@/lib/cloudSync'
import { formatFullDate } from '@/lib/format'
import { SANCTUARY_DB_SCHEMA } from '@/lib/supabase'
import { FONT_STYLES, SURFACE_STYLES, THEMES } from '@/lib/themes'
import { VANTA_EFFECTS } from '@/lib/vantaThemes'
import { MAX_IMPORT_BYTES } from '@/lib/validation'
import { useAuth } from '@/store/AuthContext'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { SkyMode } from '@/types'
import { PageHeader } from './PageHeader'

const skies: { id: SkyMode; label: string }[] = [
  { id: 'auto', label: 'Auto (time & theme)' },
  { id: 'sunrise', label: 'Sunrise' },
  { id: 'midday', label: 'Midday' },
  { id: 'dusk', label: 'Dusk' },
]

export function SettingsView() {
  const { state, actions } = useSanctuary()
  const { configured, user, signOut, leaveGuestMode } = useAuth()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [importError, setImportError] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)
  const [syncMessage, setSyncMessage] = useState('')
  const [syncBusy, setSyncBusy] = useState(false)

  function handleExport() {
    const json = actions.exportBackupJson()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `sthir-backup-${state.lastActiveDate}.json`
    link.click()
    URL.revokeObjectURL(url)
    actions.notify('Backup exported', 'Saved safely to your downloads.', 'sage')
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImportError('')
    if (file.size > MAX_IMPORT_BYTES) {
      setImportError('Backup file is too large (max 1 MB).')
      return
    }
    const text = await file.text()
    const result = actions.importBackupJson(text)
    if (!result.ok) {
      setImportError(result.error ?? 'Import failed.')
    }
  }

  async function handlePush() {
    setSyncBusy(true)
    setSyncMessage('')
    const res = await pushSnapshotToCloud(state, user?.id)
    setSyncBusy(false)
    if (res.ok) {
      setSyncMessage(
        res.data ? `Backed up on ${formatFullDate(res.data)}.` : 'Backed up to Supabase.',
      )
      actions.notify('Cloud backup saved', 'Synced safely to your private account.', 'sage')
    } else {
      setSyncMessage(res.error ?? 'Push failed.')
    }
  }

  async function handlePull() {
    setSyncBusy(true)
    setSyncMessage('')
    const res = await pullSnapshotFromCloud(user?.id)
    setSyncBusy(false)
    if (!res.ok) {
      setSyncMessage(res.error ?? 'Pull failed.')
      return
    }
    if (!res.data) {
      setSyncMessage('No cloud backup found for this account yet.')
      return
    }
    actions.applyCloudState(res.data.state)
    setSyncMessage(`Restored snapshot from ${formatFullDate(res.data.updatedAt)}.`)
    actions.notify('Cloud backup restored', 'Your devices are in sync.', 'lavender')
  }

  async function handleSignOut() {
    if (state.settings.clearOnSignOut) {
      actions.clearLocalCache()
    }
    await signOut()
  }

  return (
    <div ref={rootRef}>
      <div data-motion="reveal">
        <PageHeader
          title="Settings"
          subtitle="Make Sthir feel like home. Region set to India (en-IN · ₹ INR)."
        />
      </div>

      <div className="grid grid-cols-12 gap-5" data-motion="reveal">
        {/* Full-surface Theme Gallery */}
        <Card className="col-span-12">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <CardTitle>Themes</CardTitle>
              <CardSubtitle>
                7 full-surface palettes (Pearl Frost default + light &amp; cozy dark themes).
              </CardSubtitle>
            </div>
          </div>

          <div
            className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
            role="radiogroup"
            aria-label="Choose Sthir theme"
          >
            {THEMES.map((theme) => {
              const selected = state.settings.theme === theme.id
              return (
                <button
                  key={theme.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => actions.updateSettings({ theme: theme.id })}
                  className={`group flex flex-col overflow-hidden rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-[var(--accent-main)] ring-2 ring-[var(--accent-main)]/35 bg-cream-100/70'
                      : 'border-cream-300 bg-cream-50 hover:border-[var(--accent-mid)]'
                  }`}
                >
                  {/* Live miniature preview of canvas, card, text bars, and accent */}
                  <div
                    className="relative flex h-20 w-full items-end gap-2 rounded-xl border p-2.5"
                    style={{
                      backgroundColor: theme.preview.canvas,
                      borderColor: theme.preview.border,
                    }}
                  >
                    <div
                      className="flex h-full w-2/3 flex-col justify-between rounded-lg border p-2"
                      style={{
                        backgroundColor: theme.preview.surface,
                        borderColor: theme.preview.border,
                      }}
                    >
                      <span
                        className="h-2 w-12 rounded-full"
                        style={{ backgroundColor: theme.preview.ink, opacity: 0.8 }}
                      />
                      <span
                        className="h-1.5 w-full rounded-full"
                        style={{ backgroundColor: theme.preview.accentSoft }}
                      >
                        <span
                          className="block h-full w-3/4 rounded-full"
                          style={{ backgroundColor: theme.preview.accent }}
                        />
                      </span>
                    </div>
                    <div className="flex h-full w-1/3 flex-col justify-between">
                      <span
                        className="inline-flex h-5 w-5 items-center justify-center self-end rounded-full"
                        style={{
                          backgroundColor: theme.preview.accentSoft,
                          color: theme.preview.accent,
                        }}
                      >
                        {theme.mode === 'dark' ? <Moon size={11} /> : <Sun size={11} />}
                      </span>
                      <span
                        className="h-6 w-full rounded-lg"
                        style={{ backgroundColor: theme.preview.accent }}
                      />
                    </div>
                    {selected ? (
                      <span
                        className="absolute left-2 top-2 flex h-5 w-5 items-center justify-center rounded-full shadow-soft"
                        style={{
                          backgroundColor: theme.preview.accent,
                          color: theme.mode === 'dark' ? '#161420' : '#fdfbf7',
                        }}
                      >
                        <Check size={12} strokeWidth={3} />
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="font-serif text-base text-brown-700">{theme.name}</span>
                    <span className="rounded-full bg-cream-200/80 px-2 py-0.5 text-[10px] font-medium capitalize text-brown-600">
                      {theme.mode}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{theme.tagline}</p>
                  <p className="mt-1 text-[11px] text-[var(--ink-muted)]/85">Inspired by {theme.inspiration}</p>
                </button>
              )
            })}
          </div>
        </Card>

        <Card className="col-span-12 space-y-5 lg:col-span-7">
          <div>
            <CardTitle>Personal touch</CardTitle>
            <CardSubtitle>Greeting, typography, sky mood, and sound.</CardSubtitle>
          </div>

          <label className="block text-xs font-medium text-brown-600">
            Your name
            <input
              value={state.settings.name}
              onChange={(e) => actions.updateSettings({ name: e.target.value })}
              placeholder="Optional — shown in your greeting"
              maxLength={40}
              className="mt-1 w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm text-brown-700"
            />
          </label>

          <label className="block text-xs font-medium text-brown-600">
            Daily intention quote
            <input
              value={state.settings.dailyIntention}
              onChange={(e) => actions.updateSettings({ dailyIntention: e.target.value })}
              maxLength={140}
              className="mt-1 w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm text-brown-700"
            />
          </label>

          <div>
            <p className="text-xs font-medium text-brown-600">UI surface style</p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SURFACE_STYLES.map((surf) => (
                <button
                  key={surf.id}
                  type="button"
                  aria-pressed={state.settings.surfaceStyle === surf.id}
                  onClick={() => actions.updateSettings({ surfaceStyle: surf.id })}
                  className={`rounded-2xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    state.settings.surfaceStyle === surf.id
                      ? 'border-[var(--accent-main)] bg-[var(--accent-soft)] text-[var(--accent-deep)]'
                      : 'border-cream-300 bg-cream-50/70 text-brown-600'
                  }`}
                >
                  <p className="text-sm font-medium">{surf.label}</p>
                  <p className="text-[11px] opacity-80">{surf.description}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-brown-600">Typography studio (per area)</p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {FONT_STYLES.map((font) => (
                <button
                  key={font.id}
                  type="button"
                  aria-pressed={state.settings.fontStyle === font.id}
                  onClick={() => actions.updateSettings({ fontStyle: font.id })}
                  className={`rounded-2xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    state.settings.fontStyle === font.id
                      ? 'border-[var(--accent-main)] bg-[var(--accent-soft)] text-[var(--accent-deep)]'
                      : 'border-cream-300 bg-cream-50/70 text-brown-600'
                  }`}
                >
                  <p className="text-sm font-medium">{font.label}</p>
                  <p className="mt-0.5 text-[11px] opacity-80">{font.display} · {font.journal}</p>
                  <p className="text-[10px] opacity-70">{font.ui} · {font.metric}</p>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-[var(--ink-muted)]">
              Headings use Display serif, buttons use <span className="font-medium">Plus Jakarta Sans</span>, journal &amp; notes use <span className="font-journal italic">Newsreader</span>, and ₹ / XP / timers use <span className="font-metric font-semibold">Outfit</span>.
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-brown-600">Hero sky scene</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {skies.map((sky) => (
                <button
                  key={sky.id}
                  type="button"
                  aria-pressed={state.settings.skyMode === sky.id}
                  onClick={() => actions.updateSettings({ skyMode: sky.id })}
                  className={`rounded-2xl border px-3.5 py-2 text-xs font-medium cursor-pointer ${
                    state.settings.skyMode === sky.id
                      ? 'border-[var(--accent-main)] bg-[var(--accent-soft)] text-[var(--accent-deep)]'
                      : 'border-cream-300 bg-cream-50 text-brown-600'
                  }`}
                >
                  {sky.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-brown-600">Ambient backdrop (Vanta.js)</p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {VANTA_EFFECTS.map((ef) => (
                <button
                  key={ef.id}
                  type="button"
                  aria-pressed={state.settings.vantaEffect === ef.id}
                  onClick={() => actions.updateSettings({ vantaEffect: ef.id })}
                  className={`rounded-2xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                    state.settings.vantaEffect === ef.id
                      ? 'border-[var(--accent-main)] bg-[var(--accent-soft)] text-[var(--accent-deep)]'
                      : 'border-cream-300 bg-cream-50/70 text-brown-600'
                  }`}
                >
                  <p className="text-xs font-medium">{ef.label}</p>
                  <p className="text-[10px] opacity-80">{ef.description}</p>
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
              Automatically falls back to static pearl frost on Solid Paper, reduced motion/transparency, or hidden tabs.
            </p>
          </div>

          <label className="flex items-center justify-between gap-4 rounded-2xl bg-cream-100 p-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-brown-700">Smooth scroll (Lenis)</p>
              <p className="text-xs text-[var(--ink-muted)]">
                Soft inertial scrolling synced with GSAP. Automatically disabled when reduced motion is enabled.
              </p>
            </div>
            <input
              type="checkbox"
              checked={state.settings.smoothScroll}
              onChange={(e) => actions.updateSettings({ smoothScroll: e.target.checked })}
              className="h-5 w-5 accent-[var(--accent-main)]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 rounded-2xl bg-cream-100 p-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-brown-700">Gentle chimes</p>
              <p className="text-xs text-[var(--ink-muted)]">
                Play a soft sine chime on completions and level-ups (off by default).
              </p>
            </div>
            <input
              type="checkbox"
              checked={state.settings.soundEnabled}
              onChange={(e) => actions.updateSettings({ soundEnabled: e.target.checked })}
              className="h-5 w-5 accent-[var(--accent-main)]"
            />
          </label>
        </Card>

        <div className="col-span-12 space-y-5 lg:col-span-5">
          <Card className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle>Cloud Database Sync</CardTitle>
                <CardSubtitle>
                  Supabase Postgres (isolated <code className="text-xs">{SANCTUARY_DB_SCHEMA}</code> schema)
                </CardSubtitle>
              </div>
              <Cloud size={18} className="shrink-0 text-[var(--accent-main)]" />
            </div>

            {!configured ? (
              <p className="rounded-2xl bg-cream-100 p-3.5 text-xs leading-relaxed text-brown-600">
                Currently running <span className="font-medium text-brown-700">local-only</span>. Add{' '}
                <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to{' '}
                <code>.env.local</code> and apply the SQL migration in{' '}
                <code>supabase/migrations/</code> to enable private cloud sync.
              </p>
            ) : user ? (
              <div className="space-y-3">
                <p className="text-xs text-brown-600">
                  Signed in as <span className="font-medium text-brown-700">{user.email}</span>. Changes auto-sync privately in the background.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="soft" size="sm" disabled={syncBusy} onClick={() => void handlePush()}>
                    <CloudUpload size={14} /> Sync now
                  </Button>
                  <Button variant="subtle" size="sm" disabled={syncBusy} onClick={() => void handlePull()}>
                    <CloudDownload size={14} /> Pull latest
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => void handleSignOut()}>
                    <LogOut size={14} /> Sign out
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-brown-600">
                  You're currently exploring locally without an account. Sign in or create an account to save and sync Sthir across devices.
                </p>
                <Button size="sm" onClick={leaveGuestMode} className="w-full">
                  <LogIn size={14} /> Open sign-in screen
                </Button>
              </div>
            )}

            {syncMessage ? <p className="text-xs text-brown-600">{syncMessage}</p> : null}
          </Card>

          <Card className="space-y-4">
            <div>
              <CardTitle>Your local data</CardTitle>
              <CardSubtitle>Export or restore a validated JSON backup anytime.</CardSubtitle>
            </div>

            <div className="flex flex-col gap-2.5">
              <Button variant="soft" onClick={handleExport}>
                <Download size={15} /> Export JSON backup
              </Button>

              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImport}
                className="sr-only"
                aria-label="Import backup JSON file"
              />
              <Button variant="subtle" onClick={() => fileRef.current?.click()}>
                <Upload size={15} /> Restore from backup
              </Button>
              {importError ? <p className="text-xs text-brown-700">{importError}</p> : null}
            </div>

            <label className="flex items-start justify-between gap-3 rounded-2xl bg-cream-100 p-3.5 cursor-pointer">
              <div>
                <p className="text-xs font-medium text-brown-700">Clear local cache on sign out</p>
                <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                  Recommended on shared devices. Your synced cloud snapshot stays safe.
                </p>
              </div>
              <input
                type="checkbox"
                checked={state.settings.clearOnSignOut}
                onChange={(e) => actions.updateSettings({ clearOnSignOut: e.target.checked })}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent-main)]"
              />
            </label>

            <div className="border-t border-cream-300/60 pt-4">
              {confirmClear ? (
                <div className="space-y-2">
                  <p className="text-xs text-brown-600">
                    This permanently clears all local Sthir data on this device.
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        actions.resetToSeed()
                        setConfirmClear(false)
                      }}
                    >
                      Yes, clear all
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setConfirmClear(false)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <Button variant="ghost" size="sm" onClick={() => setConfirmClear(true)}>
                  <RotateCcw size={14} /> Clear all local data
                </Button>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
