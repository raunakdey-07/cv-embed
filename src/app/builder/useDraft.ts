import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { isBlankResume } from '../../lib/contentChecks'
import { backupDraft, discardBackup, loadBackup, loadDraft, onDraftSavedElsewhere, saveDraft, type DraftLoadStatus } from '../../lib/storage'
import { decodeResumeFromUrl, getResumeDataFromUrl, withUpdatedTimestamp } from '../../lib/utils'
import { createEmptyResume, type Resume } from '../../types/resume'

const SAVE_DEBOUNCE_MS = 900

/**
 * - `session`: saved, but only until this tab closes (local storage is full or blocked)
 * - `held`: deliberately not saved, waiting for the person to choose a CV
 */
export type SaveState = 'saving' | 'saved' | 'session' | 'held' | 'error'

/**
 * - `choose`: a linked CV is open and the person's own saved CV is untouched
 * - `replaced`: a linked or imported CV took over, and it can be undone
 */
export type IncomingState = 'none' | 'choose' | 'replaced'

interface InitialDraft {
  resume: Resume
  /** The saved CV a link was opened on top of. */
  own: Resume | null
  incoming: IncomingState
  /** Whether `resume` is already what storage holds, so there is nothing to save. */
  clean: boolean
  status: DraftLoadStatus
  preserved: boolean
}

/** What storage holds. `resume` is compared by identity with the edited one. */
interface Stored {
  resume: Resume | null
  outcome: 'saved' | 'session' | 'failed' | 'unreadable'
}

function hasUnsavedEdits({ resume, stored }: { resume: Resume; stored: Stored }): boolean {
  return resume !== stored.resume || stored.outcome === 'failed'
}

function sameContent(left: Resume, right: Resume): boolean {
  return JSON.stringify(withUpdatedTimestamp(left, '')) === JSON.stringify(withUpdatedTimestamp(right, ''))
}

function loadInitialDraft(): InitialDraft {
  const saved = loadDraft()
  const linkData = getResumeDataFromUrl(new URL(window.location.href))
  const linked = linkData ? decodeResumeFromUrl(linkData) : null

  if (linked) {
    const own = saved.resume && !isBlankResume(saved.resume) && !sameContent(saved.resume, linked) ? saved.resume : null
    return { resume: linked, own, incoming: own ? 'choose' : 'none', clean: false, status: saved.status, preserved: saved.preserved }
  }

  // A CV that was replaced can still be brought back after a reload.
  const backup = saved.resume ? loadBackup() : null

  return {
    resume: saved.resume ?? createEmptyResume(),
    own: backup,
    incoming: backup ? 'replaced' : 'none',
    clean: true,
    status: saved.status,
    preserved: saved.preserved,
  }
}

export interface DraftController {
  resume: Resume
  setResume: Dispatch<SetStateAction<Resume>>
  saveState: SaveState
  savedAt: number
  draftStatus: DraftLoadStatus
  draftPreserved: boolean
  incoming: IncomingState
  /** Goes back to the saved CV and drops the linked one. */
  keepOwn: () => void
  /** Adopts the linked CV, keeping a backup of the saved one. */
  adoptIncoming: () => void
  /** Replaces the whole document, for example from a JSON import. */
  replaceWith: (next: Resume) => void
  undoReplace: () => void
  dismiss: () => void
}

/**
 * Owns the document being edited and everything that decides when it is saved.
 *
 * The rule the rest follows: a tab only writes edits it made itself. A tab with
 * nothing unsaved never writes, not even while closing, and follows whatever
 * another tab saves. Otherwise a tab left open since this morning would put
 * this morning's CV back over this afternoon's.
 */
export function useDraft(): DraftController {
  const [initial] = useState(loadInitialDraft)
  const [resume, setResume] = useState(initial.resume)
  const [own, setOwn] = useState(initial.own)
  const [incoming, setIncoming] = useState(initial.incoming)
  const [savedAt, setSavedAt] = useState(() => Date.now())
  const [stored, setStored] = useState<Stored>({
    resume: initial.clean ? initial.resume : null,
    outcome: initial.status === 'unreadable' ? 'unreadable' : 'saved',
  })

  // Event listeners outlive a render, so they read the current values here.
  const current = useRef({ resume, stored, held: incoming === 'choose' })
  useEffect(() => {
    current.current = { resume, stored, held: incoming === 'choose' }
  }, [resume, stored, incoming])

  const save = useCallback((next: Resume) => {
    const result = saveDraft(withUpdatedTimestamp(next))
    const nextStored: Stored = { resume: next, outcome: result === 'local' ? 'saved' : result }
    current.current.stored = nextStored
    setStored(nextStored)
    setSavedAt(Date.now())
  }, [])

  useEffect(() => {
    if (incoming === 'choose' || resume === stored.resume) return
    const timer = window.setTimeout(() => save(resume), SAVE_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [resume, stored, incoming, save])

  useEffect(() => {
    const flush = () => {
      if (!current.current.held && hasUnsavedEdits(current.current)) save(current.current.resume)
    }
    // Phones often kill a background tab without ever sending pagehide.
    const flushWhenHidden = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', flushWhenHidden)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', flushWhenHidden)
    }
  }, [save])

  useEffect(() => onDraftSavedElsewhere((next) => {
    if (current.current.held || hasUnsavedEdits(current.current)) return
    setResume(next)
    setStored({ resume: next, outcome: 'saved' })
    setSavedAt(Date.now())
  }), [])

  const keepOwn = useCallback(() => {
    if (!own) return
    setResume(own)
    setStored({ resume: own, outcome: 'saved' })
    setOwn(null)
    setIncoming('none')
  }, [own])

  const adoptIncoming = useCallback(() => {
    if (own) backupDraft(own)
    setIncoming('replaced')
  }, [own])

  const replaceWith = useCallback((next: Resume) => {
    // While a linked CV is waiting for a choice, the CV worth keeping is still
    // the person's own one, not the link they were looking at.
    const previous = incoming === 'choose' ? own : isBlankResume(resume) ? null : resume
    if (previous) backupDraft(previous)
    setOwn(previous)
    setIncoming(previous ? 'replaced' : 'none')
    setResume(next)
  }, [incoming, own, resume])

  const undoReplace = useCallback(() => {
    if (!own) return
    discardBackup()
    // Storage may already hold the replacement, so this has to be saved again.
    setStored({ resume: null, outcome: 'saved' })
    setResume(own)
    setOwn(null)
    setIncoming('none')
  }, [own])

  const dismiss = useCallback(() => {
    discardBackup()
    setOwn(null)
    setIncoming('none')
  }, [])

  const saveState: SaveState = incoming === 'choose'
    ? 'held'
    : resume !== stored.resume
      ? 'saving'
      : stored.outcome === 'saved' || stored.outcome === 'session' ? stored.outcome : 'error'

  return {
    resume,
    setResume,
    saveState,
    savedAt,
    draftStatus: initial.status,
    draftPreserved: initial.preserved,
    incoming,
    keepOwn,
    adoptIncoming,
    replaceWith,
    undoReplace,
    dismiss,
  }
}
