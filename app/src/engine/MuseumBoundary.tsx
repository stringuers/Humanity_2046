import { Component, type ReactNode } from 'react'
import { useMuseumStore } from '@/store/museumStore'

interface Props { children: ReactNode }
interface State { failed: boolean }

export class MuseumBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch() {
    useMuseumStore.getState().markWebglFailed()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
