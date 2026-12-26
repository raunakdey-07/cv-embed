import type { Resume } from '../types/resume'
import { normalizeResume } from './utils'

const DRAFT_KEY = 'cvembed:draft'
const PREVIOUS_KEY = 'cvembed:draft:previous'
const QUARANTINE_KEY = 'cvembed:draft:unreadable'

export type DraftLoadStatus = 'ok' | 'missing' | 'unreadable'

export interface DraftLoadResult {
  resume: Resume | null
  status: DraftLoadStatus
  /** Raw bytes of a draft that could not be parsed, kept for recovery. */
  preserved: boolean
}

function readRaw(storage: Storage, key: string): string | null {
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

function writeRaw(storage: Storage, key: string, value: string): boolean {
  try {
    storage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

function removeRaw(storage: Storage, key: string): void {
  try {
    storage.removeItem(key)
  } catch {
    // Nothing else to do; the caller already has a usable fallback.
  }
}

function parseResume(raw: string | null): Resume | null {
  if (!raw) return null
  try {
    return normalizeResume(JSON.parse(raw) as unknown)
  } catch {
    return null
  }
}

/**
 * Where a draft ended up. `session` survives a reload but not closing the tab,
 * so callers must not present it as an ordinary save.
 */
export type DraftSaveResult = 'local' | 'session' | 'failed'

export function saveDraft(resume: Resume): DraftSaveResult {
  const serialized = JSON.stringify(resume)
  if (writeRaw(window.localStorage, DRAFT_KEY, serialized)) {
    // An earlier fallback copy is now older than the real draft.
    removeRaw(window.sessionStorage, DRAFT_KEY)
    return 'local'
  }
  return writeRaw(window.sessionStorage, DRAFT_KEY, serialized) ? 'session' : 'failed'
}

/** Keeps a copy of a CV that is about to be replaced. */
export function backupDraft(resume: Resume): boolean {
  return writeRaw(window.localStorage, PREVIOUS_KEY, JSON.stringify(resume))
}

/**
 * Moves unreadable bytes aside. Each distinct payload gets its own key: a
 * second unreadable draft must not destroy the first, or be dropped itself.
 */
function quarantine(raw: string): boolean {
  if (readRaw(window.localStorage, QUARANTINE_KEY) === null) {
    return writeRaw(window.localStorage, QUARANTINE_KEY, raw)
  }
  if (readRaw(window.localStorage, QUARANTINE_KEY) === raw) return true
  return writeRaw(window.localStorage, `${QUARANTINE_KEY}:${Date.now()}`, raw)
}

function savedTime(resume: Resume): number {
  return Date.parse(resume.meta.updatedAt) || 0
}

/**
 * Reads the saved draft, preferring the newer copy when both storages hold one.
 * The session copy is the newer one after local storage filled up mid-edit.
 *
 * A draft that exists but cannot be parsed is never silently replaced: the raw
 * bytes are moved to a quarantine key first, so the autosave that follows
 * cannot destroy a CV the user could still recover.
 */
export function loadDraft(): DraftLoadResult {
  let newest: Resume | null = null
  let unreadable = false
  let preserved = true

  for (const storage of [window.localStorage, window.sessionStorage]) {
    const raw = readRaw(storage, DRAFT_KEY)
    if (raw === null) continue

    const resume = parseResume(raw)
    if (resume) {
      if (!newest || savedTime(resume) > savedTime(newest)) newest = resume
      continue
    }

    unreadable = true
    if (quarantine(raw)) removeRaw(storage, DRAFT_KEY)
    else preserved = false
  }

  if (newest) return { resume: newest, status: 'ok', preserved: false }
  if (unreadable) return { resume: null, status: 'unreadable', preserved }
  return { resume: null, status: 'missing', preserved: false }
}

/**
 * Calls back when another tab saves the draft. The browser does not send this
 * event to the tab that did the writing.
 */
export function onDraftSavedElsewhere(callback: (resume: Resume) => void): () => void {
  const handler = (event: StorageEvent) => {
    if (event.key !== DRAFT_KEY || event.storageArea !== window.localStorage) return
    const resume = parseResume(event.newValue)
    if (resume) callback(resume)
  }
  window.addEventListener('storage', handler)
  return () => window.removeEventListener('storage', handler)
}

/** Every copy that could not be read, oldest first. */
function unreadableKeys(): string[] {
  const keys = Array.from({ length: window.localStorage.length }, (_, index) => window.localStorage.key(index) ?? '')
  return keys.filter((key) => key === QUARANTINE_KEY || key.startsWith(`${QUARANTINE_KEY}:`)).sort()
}

/** The data that could not be read, as it was saved, for the person to keep as a file. */
export function readUnreadableDrafts(): string[] {
  return unreadableKeys().map((key) => readRaw(window.localStorage, key) ?? '').filter(Boolean)
}

export function discardUnreadableDrafts(): void {
  for (const key of unreadableKeys()) removeRaw(window.localStorage, key)
}

/** The CV that a link or an import replaced, until someone lets it go. */
export function loadBackup(): Resume | null {
  return parseResume(readRaw(window.localStorage, PREVIOUS_KEY))
}

export function discardBackup(): void {
  removeRaw(window.localStorage, PREVIOUS_KEY)
}
