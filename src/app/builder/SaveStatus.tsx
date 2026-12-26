import { useEffect, useState } from 'react'
import type { SaveState } from './useDraft'

function formatRelativeTime(from: number, to: number): string {
  const seconds = Math.max(0, Math.floor((to - from) / 1000))
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

/** `announce` is for screen readers, `text` is on screen, `short` is for phones. */
const STATES: Record<SaveState, { announce: string; text: string; short: string }> = {
  saving: { announce: 'Saving draft', text: 'Saving…', short: 'Saving…' },
  saved: { announce: 'Draft saved', text: 'Saved', short: 'Saved' },
  session: { announce: 'Draft saved in this tab only', text: 'Saved in this tab only', short: 'This tab only' },
  held: { announce: 'Draft not saved yet', text: 'Not saved yet', short: 'Not saved' },
  error: { announce: 'Draft not saved', text: 'Not saved', short: 'Not saved' },
}

export function SaveStatus({ state, savedAt }: { state: SaveState; savedAt: number }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [])

  const { announce, text, short } = STATES[state]
  return (
    <span className={`save-indicator ${state}`}>
      {/* Only the change of state is announced. The time ticks, and a live region
          that ticks buries everything else a screen reader has to say. */}
      <span role="status" className="visually-hidden">{announce}</span>
      <span aria-hidden="true" className="save-text">{state === 'saved' ? `${text} ${formatRelativeTime(savedAt, now)}` : text}</span>
      <span aria-hidden="true" className="save-text-short">{short}</span>
    </span>
  )
}
