import { Suspense, lazy } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import { BuilderPage } from './app/builder/BuilderPage'
import { AppHeader } from './components/ui/AppHeader'
import { ErrorBoundary } from './components/ui/ErrorBoundary'

// The embed route carries the bridge protocol and its schemas. Splitting it
// keeps that off the builder's critical path, which is the route most visitors
// and every first visit land on.
const EmbedPage = lazy(() => import('./app/embed/EmbedPage').then((module) => ({ default: module.EmbedPage })))

function NotFoundPage() {
  return (
    <>
      <AppHeader />
      <main id="main-content" className="app-main single-pane">
        <section className="panel">
          <h2>Page not found</h2>
          <p>Check the address or return to the CV builder.</p>
          <Link className="link-button" to="/">Open CV Builder</Link>
        </section>
      </main>
    </>
  )
}

function App() {
  const location = useLocation()
  const isEmbedRoute = location.pathname.startsWith('/embed/')

  return (
    <div className={`app-shell${isEmbedRoute ? ' embed-shell' : ''}`}>
      <a className="skip-link" href="#main-content">Skip to editor</a>
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<BuilderPage />} />
          <Route path="/builder" element={<BuilderPage />} />
          <Route
            path="/embed/:resumeId"
            element={
              <Suspense fallback={<main id="main-content" className="app-main single-pane" />}>
                <EmbedPage />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </ErrorBoundary>
    </div>
  )
}

export default App
