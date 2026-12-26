import type { ReactNode } from 'react'

/** The bar at the top. It stays in view, so exporting is never a scroll away. */
export function AppHeader({ status, children }: { status?: ReactNode; children?: ReactNode }) {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <div className="brand-row">
          <h1>CV-Embed</h1>
          {status}
        </div>
        {children ? <div className="app-header-actions">{children}</div> : null}
      </div>
    </header>
  )
}
