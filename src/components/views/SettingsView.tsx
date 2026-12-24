import {
  Camera,
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  FileText,
  LogIn,
  LogOut,
  Mail,
  Minus,
  Plus,
  RotateCcw,
  Upload,
  User,
} from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { LiquidSwitch } from '@/components/ui/liquid-switch'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { pullSnapshotFromCloud } from '@/lib/cloudSync'
import { formatFullDate, formatTime12h } from '@/lib/format'
import { getLocalDateKey } from '@/lib/gamification'
import { isNotificationSupported, requestDigestPermission } from '@/lib/notifications'
import { isWebPushConfigured, subscribeToWebPush } from '@/lib/push'
import { SANCTUARY_DB_SCHEMA } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { MAX_IMPORT_BYTES } from '@/lib/validation'
import { useAuth } from '@/store/AuthContext'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { AccentPalette, CairnSkin, GreetingTone, WallpaperPreset } from '@/types'
import { PageHeader } from './PageHeader'

const APPLE_ACCENTS: { id: AccentPalette; label: string; hex: string }[] = [
  { id: 'blue', label: 'Blue', hex: '#007aff' },
  { id: 'teal', label: 'Teal', hex: '#30b0c7' },
  { id: 'orange', label: 'Orange', hex: '#ff9500' },
  { id: 'pink', label: 'Pink', hex: '#ff2d55' },
]

const WALLPAPERS: { id: WallpaperPreset; label: string }[] = [
  { id: 'aurora', label: 'Aurora' },
  { id: 'dune', label: 'Dune' },
  { id: 'ocean', label: 'Ocean' },
  { id: 'forest', label: 'Forest' },
]

const GREETING_TONES: { id: GreetingTone; label: string }[] = [
  { id: 'gentle', label: 'Gentle' },
  { id: 'cheerful', label: 'Cheerful' },
  { id: 'minimal', label: 'Minimal' },
]

const CAIRN_SKINS: { id: CairnSkin; label: string }[] = [
  { id: 'classic', label: 'Classic' },
  { id: 'jade', label: 'Jade' },
  { id: 'amber', label: 'Amber' },
  { id: 'moonstone', label: 'Moonstone' },
]

export function SettingsView() {
  const { state, actions, meta } = useSanctuary()
  const { configured, user, signOut, openUserProfile, leaveGuestMode } = useAuth()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [importError, setImportError] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)
  const [syncMessage, setSyncMessage] = useState('')
  const [syncBusy, setSyncBusy] = useState(false)

  const displayName = state.settings.name || user?.name || user?.email || 'Your Profile'
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

  function handleExportJson() {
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

  function handleExportMarkdown() {
    const today = getLocalDateKey()
    const schedule = state.scheduleItems
      .filter((s) => s.date === today)
      .sort((a, b) => a.time.localeCompare(b.time))
    const water = state.hydrationHistory[today] ?? state.hydration
    const mood = state.moodHistory.find((m) => m.date === today)?.mood ?? state.mood
    const energy = state.energyHistory.find((e) => e.date === today)?.value

    const lines = [
      `# Sthir Daily Summary — ${formatFullDate(today)}`,
      '',
      `- **Water:** ${water} / ${state.hydrationTarget} glasses`,
      `- **Mood:** ${mood}`,
      energy ? `- **Energy:** ${energy} / 5` : null,
      state.dayFocus[today] ? `- **Focus:** ${state.dayFocus[today]}` : null,
      '',
      '## Schedule',
      ...(schedule.length
        ? schedule.map((s) => `- [${s.completed ? 'x' : ' '}] ${formatTime12h(s.time)} — ${s.title}`)
        : ['- No items scheduled.']),
      '',
      '## Habits',
      ...(state.habits.length
        ? state.habits.map((h) => {
            const done = h.completedDates.includes(today)
            return `- [${done ? 'x' : ' '}] ${h.label}${h.streak > 0 ? ` (${h.streak}d streak)` : ''}`
          })
        : ['- No habits added.']),
      '',
      '## Trackers',
      ...(state.trackers.length
        ? state.trackers.map((t) => `- [${t.completedDates.includes(today) ? 'x' : ' '}] ${t.label}`)
        : ['- No trackers added.']),
    ].filter((line): line is string => line !== null)

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `sthir-summary-${today}.md`
    link.click()
    URL.revokeObjectURL(url)
    actions.notify('Daily summary exported', 'Saved as Markdown for Notes or Obsidian.', 'sage')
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

  async function handlePush(force = false) {
    setSyncBusy(true)
    setSyncMessage('')
    const res = await actions.syncNow(force)
    setSyncBusy(false)
    if (res.ok) {
      setSyncMessage('Synced to cloud.')
      actions.notify('Cloud backup saved', 'Synced safely to your private account.', 'sage')
    } else {
      setSyncMessage(res.error ?? 'Push failed.')
    }
  }

  async function handleUseCloud() {
    setSyncBusy(true)
    setSyncMessage('')
    const res = await actions.resolveConflictUseCloud()
    setSyncBusy(false)
    if (!res.ok) setSyncMessage(res.error ?? 'Could not load cloud copy.')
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
    actions.applyCloudState(res.data.state, res.data.updatedAt)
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
    <div ref={rootRef} className="mx-auto max-w-4xl">
      <div data-motion="reveal">
        <PageHeader
          title="Settings"
          subtitle="Profile, daily goals, preferences, sync, and backups."
        />
      </div>

      <div className="space-y-5" data-motion="reveal">
        {/* Profile Card (Avatar, Photo, Name, Email, Daily Intention) */}
        <Card className="space-y-5 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cream-300/55 pb-5">
            <div className="flex min-w-0 items-center gap-4">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-cream-300 bg-cream-200 text-base font-semibold text-brown-700">
                {user?.imageUrl ? (
                  <img
                    src={user.imageUrl}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : initials ? (
                  <span>{initials}</span>
                ) : (
                  <User size={22} className="text-[var(--ink-muted)]" />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-serif text-lg font-medium text-brown-700">
                  {displayName}
                </h2>
                <p className="truncate text-xs text-[var(--ink-muted)]">
                  {user?.email ?? 'Local profile · Not signed in'}
                </p>
              </div>
            </div>

            {configured && user ? (
              <Button variant="soft" size="sm" onClick={openUserProfile} className="rounded-xl">
                <Camera size={14} /> Edit photo &amp; account
              </Button>
            ) : configured ? (
              <Button size="sm" onClick={leaveGuestMode} className="rounded-xl">
                <LogIn size={14} /> Sign in
              </Button>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-xs font-medium text-brown-600">
              Display name
              <input
                value={state.settings.name}
                onChange={(e) => actions.updateSettings({ name: e.target.value })}
                placeholder="Shown in your greeting"
                maxLength={40}
                className="mt-1.5 h-11 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-3.5 text-sm text-brown-700"
              />
            </label>

            <label className="block text-xs font-medium text-brown-600">
              Daily intention
              <input
                value={state.settings.dailyIntention}
                onChange={(e) => actions.updateSettings({ dailyIntention: e.target.value })}
                maxLength={140}
                className="mt-1.5 h-11 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-3.5 text-sm text-brown-700"
              />
            </label>
          </div>
        </Card>

        {/* Daily Goals & Preferences — uniform Finora-style grouped rows */}
        <Card className="space-y-3 rounded-2xl p-6">
          <div className="pb-1">
            <CardTitle>Preferences</CardTitle>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-cream-300/60 bg-cream-50/55 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-brown-700">Daily water target</p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Number of glasses tracked each day on Today.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                aria-label="Decrease daily water target"
                disabled={state.hydrationTarget <= 4}
                onClick={() => actions.setHydrationTarget(state.hydrationTarget - 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-cream-300 bg-cream-50 text-brown-700 transition-colors hover:bg-cream-200 disabled:opacity-40 cursor-pointer"
              >
                <Minus size={14} />
              </button>
              <span className="font-metric w-7 text-center text-sm font-semibold text-brown-700">
                {state.hydrationTarget}
              </span>
              <button
                type="button"
                aria-label="Increase daily water target"
                disabled={state.hydrationTarget >= 16}
                onClick={() => actions.setHydrationTarget(state.hydrationTarget + 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-cream-300 bg-cream-50 text-brown-700 transition-colors hover:bg-cream-200 disabled:opacity-40 cursor-pointer"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          <LiquidSwitch
            checked={state.settings.smoothScroll}
            onChange={(next) => actions.updateSettings({ smoothScroll: next })}
            label="Smooth scroll"
            description="Soft inertial scrolling. Automatically disabled when reduced motion is enabled."
          />

          <LiquidSwitch
            checked={state.settings.soundEnabled}
            onChange={(next) => actions.updateSettings({ soundEnabled: next })}
            label="Gentle chimes"
            description="Play a soft chime when focus sessions finish or you level up."
          />

          <LiquidSwitch
            checked={state.settings.digestEnabled}
            disabled={!isNotificationSupported()}
            onChange={(next) => {
              if (!next) {
                actions.updateSettings({ digestEnabled: false })
                return
              }
              void requestDigestPermission().then(async (granted) => {
                actions.updateSettings({ digestEnabled: granted })
                if (!granted) {
                  actions.notify(
                    'Notifications blocked',
                    'Enable browser notifications for Sthir in site settings to receive morning digests.',
                    'neutral',
                  )
                  return
                }
                if (user?.id && isWebPushConfigured()) {
                  const pushRes = await subscribeToWebPush(user.id)
                  if (!pushRes.ok) {
                    actions.notify('Background push unavailable', pushRes.error ?? 'In-app digest stays active.', 'neutral')
                  }
                }
              })
            }}
            label="Morning digest & push alert"
            description={
              isWebPushConfigured()
                ? 'Subscribes this device for background Web Push alerts.'
                : 'Runs once daily while Sthir is open. Set VITE_VAPID_PUBLIC_KEY + server sender for closed-tab push.'
            }
          />

          <LiquidSwitch
            checked={state.settings.hapticsEnabled ?? true}
            onChange={(next) => actions.updateSettings({ hapticsEnabled: next })}
            label="Mobile haptics"
            description="Subtle vibration pulse on check-offs (supported mobile browsers)."
          />

          <LiquidSwitch
            checked={state.settings.cycleTrackingEnabled ?? false}
            onChange={(next) => actions.updateSettings({ cycleTrackingEnabled: next })}
            label="Cycle & symptom log"
            description="Optional private tracker in Wellness (off by default, local-first)."
          />

          <LiquidSwitch
            checked={state.settings.clearOnSignOut}
            onChange={(next) => actions.updateSettings({ clearOnSignOut: next })}
            label="Clear local cache on sign out"
            description="Recommended on shared devices. Your cloud snapshot stays safe."
          />
        </Card>

        {/* Personalisation: Apple System Accents, Frost Wallpapers, Cairn Builder, Weekly Theme & Buddy */}
        <Card className="space-y-4 rounded-2xl p-6">
          <CardTitle>Personalisation</CardTitle>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Accent Colour */}
            <div className="rounded-xl border border-cream-300/60 bg-cream-50/55 p-3.5">
              <p className="text-xs font-medium text-brown-700">Accent colour</p>
              <div className="mt-2.5 flex items-center gap-2.5">
                {APPLE_ACCENTS.map((a) => {
                  const active = state.settings.accent === a.id
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => actions.updateSettings({ accent: a.id })}
                      aria-label={`Accent ${a.label}`}
                      aria-pressed={active}
                      title={a.label}
                      className={cn(
                        'h-7 w-7 rounded-full border-2 transition-transform cursor-pointer',
                        active ? 'scale-110 border-brown-700 ring-2 ring-offset-2 ring-offset-transparent' : 'border-white/70 opacity-85 hover:opacity-100',
                      )}
                      style={{ backgroundColor: a.hex }}
                    />
                  )
                })}
              </div>
            </div>

            {/* Frost Wallpaper Preset */}
            <div className="rounded-xl border border-cream-300/60 bg-cream-50/55 p-3.5">
              <p className="text-xs font-medium text-brown-700">Frost backdrop</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {WALLPAPERS.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => actions.updateSettings({ wallpaper: w.id })}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-xs font-medium cursor-pointer',
                      (state.settings.wallpaper ?? 'aurora') === w.id
                        ? 'pill-active'
                        : 'bg-cream-200/70 text-brown-600',
                    )}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Greeting Tone */}
            <div className="rounded-xl border border-cream-300/60 bg-cream-50/55 p-3.5">
              <p className="text-xs font-medium text-brown-700">Greeting tone</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {GREETING_TONES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => actions.updateSettings({ greetingTone: t.id })}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-xs font-medium cursor-pointer',
                      (state.settings.greetingTone ?? 'gentle') === t.id
                        ? 'pill-active'
                        : 'bg-cream-200/70 text-brown-600',
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Cairn Builder (stone skin + stack name) */}
            <div className="rounded-xl border border-cream-300/60 bg-cream-50/55 p-3.5">
              <p className="text-xs font-medium text-brown-700">Cairn stones</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {CAIRN_SKINS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => actions.updateSettings({ cairnSkin: s.id })}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-xs font-medium cursor-pointer',
                      (state.settings.cairnSkin ?? 'classic') === s.id
                        ? 'pill-active'
                        : 'bg-cream-200/70 text-brown-600',
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block text-xs font-medium text-brown-600">
              Weekly theme word
              <input
                value={state.settings.weeklyWord ?? ''}
                onChange={(e) => actions.updateSettings({ weeklyWord: e.target.value })}
                placeholder="e.g. Steady, Depth, Ease"
                maxLength={28}
                className="mt-1 h-9 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-3 text-xs text-brown-700"
              />
            </label>
            <label className="block text-xs font-medium text-brown-600">
              Cairn stack name
              <input
                value={state.settings.cairnName ?? 'My Cairn'}
                onChange={(e) => actions.updateSettings({ cairnName: e.target.value })}
                placeholder="My Cairn"
                maxLength={32}
                className="mt-1 h-9 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-3 text-xs text-brown-700"
              />
            </label>
            <label className="block text-xs font-medium text-brown-600">
              Glass / bottle size (ml)
              <input
                type="number"
                min={100}
                max={2000}
                step={50}
                value={state.settings.bottleSizeMl ?? 250}
                onChange={(e) =>
                  actions.updateSettings({
                    bottleSizeMl: Math.max(100, Math.min(2000, Number(e.target.value) || 250)),
                  })
                }
                className="mt-1 h-9 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-3 text-xs text-brown-700"
              />
            </label>
          </div>

          {/* Accountability Buddy (opt-in one-click gentle weekly email draft) */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cream-300/60 bg-cream-50/55 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-brown-700">Accountability buddy</p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">Weekly email check-in</p>
            </div>
            <Button
              size="sm"
              variant="soft"
              onClick={() => {
                const bestStreak = state.habits.reduce((m, h) => Math.max(m, h.streak), 0)
                const focusMin = Object.values(state.focusHistory).reduce((a, f) => a + f.minutes, 0)
                const subject = encodeURIComponent(`My Sthir weekly check-in${state.settings.weeklyWord ? ` · ${state.settings.weeklyWord}` : ''}`)
                const body = encodeURIComponent(
                  `Hey! Quick calm check-in from my week:\n\n• Best habit streak: ${bestStreak} days\n• Total focus logged: ${focusMin} minutes\n• Daily water target: ${state.hydrationTarget} glasses\n• Intention: ${state.settings.dailyIntention}\n\nSent privately from Sthir.`,
                )
                window.location.href = `mailto:?subject=${subject}&body=${body}`
              }}
            >
              <Mail size={13} /> Draft email
            </Button>
          </div>
        </Card>

        {/* Cloud Sync & Data side by side */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Card className="flex flex-col justify-between gap-4 rounded-2xl p-6">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle>Cloud Sync</CardTitle>
                  <CardSubtitle>
                    Private <code className="text-xs">{SANCTUARY_DB_SCHEMA}</code> schema
                  </CardSubtitle>
                </div>
                <span className="icon-well">
                  <Cloud size={15} />
                </span>
              </div>

              {!configured ? (
                <p className="rounded-xl bg-cream-200/70 p-3.5 text-xs leading-relaxed text-brown-600">
                  Running <span className="font-medium text-brown-700">local-only</span>. Add Supabase keys to enable cross-device sync.
                </p>
              ) : user ? (
                <div className="space-y-2">
                  <p className="text-xs leading-relaxed text-brown-600">
                    Signed in as <span className="font-medium text-brown-700">{user.email}</span>.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span
                      className={
                        meta.syncStatus.phase === 'conflict' || meta.syncStatus.phase === 'error'
                          ? 'status-danger rounded-full px-2.5 py-0.5 font-medium'
                          : meta.syncStatus.phase === 'pending'
                            ? 'status-warn rounded-full px-2.5 py-0.5 font-medium'
                            : 'status-accent rounded-full px-2.5 py-0.5 font-medium'
                      }
                    >
                      {meta.syncStatus.phase === 'syncing'
                        ? 'Syncing…'
                        : meta.syncStatus.phase === 'pending'
                          ? 'Unsynced changes pending'
                          : meta.syncStatus.phase === 'conflict'
                            ? 'Conflict detected'
                            : meta.syncStatus.phase === 'error'
                              ? 'Sync failed'
                              : 'Up to date'}
                    </span>
                    {meta.syncStatus.lastSyncedAt ? (
                      <span className="font-metric text-[var(--ink-muted)]">
                        Last synced {formatFullDate(meta.syncStatus.lastSyncedAt)}
                      </span>
                    ) : null}
                  </div>
                  {meta.syncStatus.lastError ? (
                    <p className="text-xs text-rose-700 dark:text-rose-300">
                      {meta.syncStatus.lastError}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="text-xs text-brown-600">
                  Sign in to sync your Sthir data across devices.
                </p>
              )}
              {syncMessage ? <p className="text-xs text-[var(--accent-deep)]">{syncMessage}</p> : null}
            </div>

            {configured && user ? (
              <div className="flex flex-wrap gap-2">
                {meta.syncStatus.phase === 'conflict' ? (
                  <>
                    <Button variant="soft" size="sm" disabled={syncBusy} onClick={() => void handleUseCloud()} className="rounded-xl">
                      <CloudDownload size={14} /> Use cloud copy
                    </Button>
                    <Button variant="danger" size="sm" disabled={syncBusy} onClick={() => void handlePush(true)} className="rounded-xl">
                      <CloudUpload size={14} /> Keep mine (overwrite)
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="soft" size="sm" disabled={syncBusy} onClick={() => void handlePush(false)} className="rounded-xl">
                      <CloudUpload size={14} /> {meta.syncStatus.phase === 'error' ? 'Retry sync' : 'Sync now'}
                    </Button>
                    <Button variant="subtle" size="sm" disabled={syncBusy} onClick={() => void handlePull()} className="rounded-xl">
                      <CloudDownload size={14} /> Pull latest
                    </Button>
                  </>
                )}
                <Button variant="ghost" size="sm" onClick={() => void handleSignOut()} className="rounded-xl">
                  <LogOut size={14} /> Sign out
                </Button>
              </div>
            ) : configured ? (
              <Button size="sm" onClick={leaveGuestMode} className="w-full rounded-xl">
                <LogIn size={14} /> Open sign-in screen
              </Button>
            ) : null}
          </Card>

          <Card className="space-y-4 rounded-2xl p-6">
            <div>
              <CardTitle>Your data</CardTitle>
              <CardSubtitle>Backups, Markdown export, and reset.</CardSubtitle>
            </div>

            <div className="flex flex-col gap-2">
              <Button variant="soft" size="sm" onClick={handleExportJson} className="h-10 justify-center rounded-xl">
                <Download size={14} /> Export JSON backup
              </Button>
              <Button variant="subtle" size="sm" onClick={handleExportMarkdown} className="h-10 justify-center rounded-xl">
                <FileText size={14} /> Export daily summary (.md)
              </Button>

              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImport}
                className="sr-only"
                aria-label="Import backup JSON file"
              />
              <Button variant="subtle" size="sm" onClick={() => fileRef.current?.click()} className="h-10 justify-center rounded-xl">
                <Upload size={14} /> Restore from backup
              </Button>
              {importError ? <p className="text-xs text-rose-700 dark:text-rose-300">{importError}</p> : null}
            </div>

            <div className="border-t border-cream-300/60 pt-3">
              {confirmClear ? (
                <div className="space-y-2">
                  <p className="text-xs text-brown-600">
                    Permanently clear all local Sthir data on this device?
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="danger"
                      size="sm"
                      className="rounded-xl"
                      onClick={() => {
                        actions.resetToSeed()
                        setConfirmClear(false)
                      }}
                    >
                      Yes, clear all
                    </Button>
                    <Button variant="ghost" size="sm" className="rounded-xl" onClick={() => setConfirmClear(false)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <Button variant="ghost" size="sm" className="rounded-xl" onClick={() => setConfirmClear(true)}>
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
