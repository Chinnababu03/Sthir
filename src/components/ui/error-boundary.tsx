import { AlertTriangle, Download, RotateCw } from 'lucide-react'
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from './button'

interface ErrorBoundaryProps {
  children: ReactNode
  scope?: string
}

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

/**
 * Calm frosted recovery boundary preventing blank-screen crashes on render errors
 * or stale lazy chunks after deployments. Offers Reload + local backup export.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Something unexpected interrupted this view.',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error(`[Sthir ErrorBoundary:${this.props.scope ?? 'app'}]`, error, info)
    }
  }

  private handleExportLocal = () => {
    try {
      const dump: Record<string, string> = {}
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i)
        if (key && key.startsWith('sanctuary:state:')) {
          const val = window.localStorage.getItem(key)
          if (val) dump[key] = val
        }
      }
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `sthir-recovery-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      // ignore storage access issues
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div className="flex min-h-[50vh] items-center justify-center p-6">
        <div className="glass-card max-w-md space-y-4 rounded-3xl p-8 text-center">
          <div className="status-warn mx-auto flex h-12 w-12 items-center justify-center rounded-2xl">
            <AlertTriangle size={22} />
          </div>
          <h2 className="font-serif text-2xl text-brown-700">A quiet pause</h2>
          <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
            This screen ran into a hiccup (often after an update). Your local data is still safely stored in your browser.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Button onClick={() => window.location.reload()}>
              <RotateCw size={14} /> Reload Sthir
            </Button>
            <Button variant="subtle" onClick={this.handleExportLocal}>
              <Download size={14} /> Export backup
            </Button>
          </div>
        </div>
      </div>
    )
  }
}
