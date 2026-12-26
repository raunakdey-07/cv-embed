import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  failed: boolean
}

/**
 * Shown instead of a blank page when a screen fails to render or to download.
 * The usual cause is harmless: a new version was deployed while this tab was
 * open, so the file for the next screen no longer exists. Reloading fixes it.
 */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('CV-Embed could not show this screen.', error, info.componentStack)
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children

    return (
      <main id="main-content" className="app-main single-pane">
        <section className="panel" role="alert">
          <h2>This page could not be shown</h2>
          <p>Reloading usually fixes it. A CV saved in this browser is still there.</p>
          <button type="button" className="link-button" onClick={() => window.location.reload()}>Reload</button>
        </section>
      </main>
    )
  }
}
