import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'

export interface AreaErrorBoundaryProps {
  label: string
  fallback?: ReactNode
  /** Places the message in the middle of a full-size parent. */
  centered?: boolean
  children: ReactNode
}

interface AreaErrorBoundaryState {
  hasError: boolean
  message: string
}

export class AreaErrorBoundary extends Component<
  AreaErrorBoundaryProps,
  AreaErrorBoundaryState
> {
  constructor(props: AreaErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error: Error): AreaErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Beklenmeyen bir görünüm hatası oluştu.',
    }
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error is captured into local recovery state without crashing the route.
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' })
  }

  override render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }
      return (
        <div
          role="alert"
          className={`${this.props.centered ? 'absolute left-1/2 top-1/2 w-[min(90vw,28rem)] -translate-x-1/2 -translate-y-1/2 ' : ''}pointer-events-auto hud-glass-strong flex max-w-md flex-col items-center gap-3 rounded-2xl border border-amber-400/35 p-5 text-center text-slate-100`}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-amber-400/40 bg-amber-500/15 text-amber-300">
            <AlertTriangle className="h-5 w-5" strokeWidth={1.5} />
          </span>
          <div>
            <p className="text-sm font-bold text-white">
              {this.props.label} geçici olarak yüklenemedi
            </p>
            <p className="mt-1 text-xs text-slate-300">
              {/webgl/i.test(this.state.message)
                ? 'Tarayıcında 3D kapalı. Tarayıcı ayarlarından donanım hızlandırmayı açıp sayfayı yenile.'
                : this.state.message}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#14102a] hover:bg-white/85 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Yeniden Dene</span>
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
