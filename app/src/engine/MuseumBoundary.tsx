import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useMuseumStore } from '@/store/museumStore'

interface Props { children: ReactNode }
interface State { failed: boolean }

export class MuseumBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    useMuseumStore.getState().toggleMode2d()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
