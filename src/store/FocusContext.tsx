import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { getLocalDateKey } from '@/lib/gamification'
import { playGentleChime } from '@/lib/sound'
import { useSanctuary } from '@/store/SanctuaryContext'

export interface FocusContextValue {
  minutes: number
  secondsLeft: number
  totalSeconds: number
  elapsedSeconds: number
  ratio: number
  running: boolean
  isSessionActive: boolean
  sessionLabel: string
  todaySessions: number
  todayMinutes: number
  formattedTime: string
  selectPreset: (nextMinutes: number) => void
  setSessionLabel: (label: string) => void
  toggle: () => void
  pause: () => void
  reset: () => void
}

const FocusContext = createContext<FocusContextValue | null>(null)

/**
 * Global Focus timer synced through `SanctuaryState.focusHistory` so completed sessions
 * automatically cloud-sync, export in JSON backups, and restore cleanly across devices.
 */
export function FocusProvider({ children }: { children: ReactNode }) {
  const { state, actions } = useSanctuary()
  const [minutes, setMinutes] = useState(25)
  const [secondsLeft, setSecondsLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [sessionLabel, setSessionLabel] = useState('')

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false)
          const today = getLocalDateKey()
          queueMicrotask(() => {
            actions.recordFocusSession(today, minutes)
            actions.recordPomodoroPlant(minutes, 'bloomed')
            if (state.settings.soundEnabled) playGentleChime()
            actions.notify(
              'Focus session complete',
              sessionLabel.trim()
                ? `Finished ${minutes}m on "${sessionLabel.trim()}".`
                : `You stayed steady for ${minutes} minutes.`,
              'sage',
            )
          })
          return minutes * 60
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [running, minutes, sessionLabel, state.settings.soundEnabled, actions])

  const selectPreset = useCallback((nextMinutes: number) => {
    const safe = Math.min(120, Math.max(5, Math.round(nextMinutes)))
    setRunning(false)
    setMinutes(safe)
    setSecondsLeft(safe * 60)
  }, [])

  const toggle = useCallback(() => {
    setRunning((prev) => !prev)
  }, [])

  const pause = useCallback(() => {
    setRunning(false)
  }, [])

  const reset = useCallback(() => {
    const elapsed = minutes * 60 - secondsLeft
    if (elapsed >= 120) {
      actions.recordPomodoroPlant(Math.round(elapsed / 60), 'wilted')
    }
    setRunning(false)
    setSecondsLeft(minutes * 60)
  }, [actions, minutes, secondsLeft])

  const value = useMemo<FocusContextValue>(() => {
    const totalSeconds = minutes * 60
    const elapsedSeconds = Math.max(0, totalSeconds - secondsLeft)
    const ratio = elapsedSeconds / Math.max(1, totalSeconds)
    const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
    const ss = String(secondsLeft % 60).padStart(2, '0')
    const today = getLocalDateKey()
    const currentLog = state.focusHistory[today] ?? { sessions: 0, minutes: 0 }
    return {
      minutes,
      secondsLeft,
      totalSeconds,
      elapsedSeconds,
      ratio,
      running,
      isSessionActive: running || elapsedSeconds > 0,
      sessionLabel,
      todaySessions: currentLog.sessions,
      todayMinutes: currentLog.minutes,
      formattedTime: `${mm}:${ss}`,
      selectPreset,
      setSessionLabel,
      toggle,
      pause,
      reset,
    }
  }, [minutes, secondsLeft, running, sessionLabel, state.focusHistory, selectPreset, toggle, pause, reset])

  return <FocusContext value={value}>{children}</FocusContext>
}

// oxlint-disable-next-line react/only-export-components
export function useFocus(): FocusContextValue {
  const ctx = use(FocusContext)
  if (!ctx) throw new Error('useFocus must be used within FocusProvider')
  return ctx
}
