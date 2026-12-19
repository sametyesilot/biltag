import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { RotateCcw } from 'lucide-react'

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
          className={`${this.props.centered ? 'absolute left-1/2 top-1/2 w-[min(90vw,28rem)] -translate-x-1/2 -translate-y-1/2 ' : ''}pointer-events-auto room-surface flex max-w-md flex-col items-center gap-3 rounded-2xl p-5 text-center`}
        >
          <div>
            <p className="text-base font-semibold">
              {this.props.label} geçici olarak yüklenemedi
            </p>
            <p className="mt-1 text-sm text-white/75">
              {/webgl/i.test(this.state.message)
                ? 'Tarayıcında 3D kapalı. Tarayıcı ayarlarından donanım hızlandırmayı açıp sayfayı yenile.'
                : this.state.message}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-ink hover:bg-white/85 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Yeniden dene</span>
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
