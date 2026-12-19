import { Component, Suspense } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Environment } from '@react-three/drei'

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  override render() {
    return this.state.failed ? <hemisphereLight args={['#ffffff', '#8a7f99', 1.2]} /> : this.props.children
  }
}

/** The HDR comes from an outside server: until it arrives, or if it never does, the 3D scene still shows. */
export function SafeEnvironment(props: ComponentProps<typeof Environment>) {
  return (
    <Guard>
      <Suspense fallback={null}>
        <Environment {...props} />
      </Suspense>
    </Guard>
  )
}
