/**
 * A safety net for drawing errors. Normally, if any component throws while React draws it,
 * React takes the WHOLE page down and the player sees a blank black screen (that's what
 * happened once when a ship sailed in the sea battle). An "error boundary" is React's way to
 * catch that: when anything inside it throws while drawing, React draws the boundary's
 * `fallback` in its place instead, and the rest of the page (the tabs, the save bar) keeps working.
 *
 * React only offers this as a class component (an older way to write components, with
 * `state` and methods instead of hooks), so this is the one class component in the game.
 * - getDerivedStateFromError runs when a child throws, and remembers the error in `state`.
 * - componentDidCatch runs just after, and tells `onError` (the naval playback uses it to skip
 *   to the next event, so a broken animation is skipped instead of hanging the battle).
 * Give the boundary a `key` that changes (like the open tab's name) to start it fresh.
 */
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
  /** What to draw in place of the children once one has thrown. Left out: a short message (DrawingFailed). */
  fallback?: ReactNode
  /** Called once with the error, after the fallback is up. */
  onError?: (error: unknown) => void
}

interface ErrorBoundaryState {
  /** True once a child has thrown (kept apart from `error`, since anything can be thrown, even null). */
  failed: boolean
  /** What the child threw. */
  error: unknown
}

/** The message shown in place of a screen that failed to draw. The game itself is fine and keeps saving. */
export const DrawingFailed = ({ error }: { error: unknown }) => {
  return (
    <section className="panel" role="alert">
      <h2>Something went wrong drawing this screen</h2>
      <p className="shop-detail">Your game is safe and still saving. Open another tab, then come back to try again.</p>
      <p className="shop-detail">{errorText(error)}</p>
    </section>
  )
}

/** The error's message (or the thing thrown, as text), for the player to pass on. */
export const errorText = (error: unknown): string => {
  return error instanceof Error ? error.message : String(error)
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false, error: null }

  /** React calls this when a child throws while drawing: the new state draws the fallback. */
  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { failed: true, error }
  }

  /** React calls this once the fallback is up: the error goes to the browser's console, and to onError. */
  componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error('A screen failed to draw:', error, info.componentStack)
    this.props.onError?.(error)
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children
    return this.props.fallback === undefined ? <DrawingFailed error={this.state.error} /> : this.props.fallback
  }
}
