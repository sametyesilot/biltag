import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { AlertTriangle, Layers, RotateCcw } from 'lucide-react'

export interface AreaErrorBoundaryProps {
  label: string
  fallback?: ReactNode
  onFallbackToLite?: () => void
  children: ReactNode
}

interface AreaErrorBoundaryState {
  hasError: boolean
  message: string
}

export function detectWebGLAvailable(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return true
  try {
    const canvas = document.createElement('canvas')
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('experimental-webgl')
    if (!gl) return false
    const ext = (gl as WebGLRenderingContext).getExtension?.('WEBGL_lose_context')
    ext?.loseContext?.()
    return true
  } catch {
    return false
  }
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
          className="pointer-events-auto hud-glass-strong flex max-w-md flex-col items-center gap-3 rounded-2xl border border-amber-400/35 p-5 text-center text-slate-100"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-amber-400/40 bg-amber-500/15 text-amber-300">
            <AlertTriangle className="h-5 w-5" strokeWidth={1.5} />
          </span>
          <div>
            <p className="text-sm font-bold text-white font-[var(--font-heading)]">
              {this.props.label} geçici olarak yüklenemedi
            </p>
            <p className="mt-1 text-xs text-slate-300">{this.state.message}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Yeniden Dene</span>
            </button>
            {this.props.onFallbackToLite && (
              <button
                type="button"
                onClick={() => {
                  this.props.onFallbackToLite?.()
                  this.handleReset()
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-4 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>2D Hafif Moda Geç</span>
              </button>
            )}
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
