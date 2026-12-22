import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createEmptyResume } from '../types/resume'
import { backupDraft, loadDraft, onDraftSavedElsewhere, saveDraft } from './storage'

class MemoryStorage implements Storage {
  private values = new Map<string, string>()

  get length(): number {
    return this.values.size
  }

  clear(): void {
    this.values.clear()
  }

  getItem(key: string): string | null {
    return this.values.get(key) ?? null
  }

  key(index: number): string | null {
    return [...this.values.keys()][index] ?? null
  }

  removeItem(key: string): void {
    this.values.delete(key)
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value)
  }

  [name: string]: unknown
}

class FailingStorage extends MemoryStorage {
  override setItem(): void {
    throw new DOMException('Storage unavailable', 'SecurityError')
  }
}

describe('draft storage', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        localStorage: new MemoryStorage(),
        sessionStorage: new MemoryStorage(),
      },
    })
  })

  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'window')
    vi.restoreAllMocks()
  })

  it('persists to local storage and reads the normalized resume', () => {
    const resume = createEmptyResume()
    resume.basics.name = 'Saved User'

    expect(saveDraft(resume)).toBe('local')
    expect(window.localStorage.getItem('cvembed:draft')).toContain('Saved User')
    expect(loadDraft().resume?.basics.name).toBe('Saved User')
    expect(loadDraft().status).toBe('ok')
  })

  it('prefers the current local draft over an older session draft', () => {
    const local = createEmptyResume()
    local.basics.name = 'Local User'
    local.meta.updatedAt = '2026-01-02T00:00:00.000Z'
    const session = createEmptyResume()
    session.basics.name = 'Session User'
    session.meta.updatedAt = '2026-01-01T00:00:00.000Z'
    window.localStorage.setItem('cvembed:draft', JSON.stringify(local))
    window.sessionStorage.setItem('cvembed:draft', JSON.stringify(session))

    expect(loadDraft().resume?.basics.name).toBe('Local User')
  })

  it('falls back to session storage when local storage is blocked', () => {
    Object.defineProperty(window, 'localStorage', { configurable: true, value: new FailingStorage() })
    const resume = createEmptyResume()
    resume.basics.name = 'Session User'

    expect(saveDraft(resume)).toBe('session')
    expect(loadDraft().resume?.basics.name).toBe('Session User')
  })

  it('drops unknown persisted fields while preserving known data', () => {
    window.localStorage.setItem('cvembed:draft', JSON.stringify({
      ...createEmptyResume(),
      unknownField: 'ignored',
    }))

    const result = loadDraft()
    expect(result.resume?.basics.name).toBe('')
    expect(result.resume).not.toHaveProperty('unknownField')
    expect(result.status).toBe('ok')
  })

  it('reports failure when both storage scopes are blocked', () => {
    Object.defineProperty(window, 'localStorage', { configurable: true, value: new FailingStorage() })
    Object.defineProperty(window, 'sessionStorage', { configurable: true, value: new FailingStorage() })

    expect(saveDraft(createEmptyResume())).toBe('failed')
  })

  it('reports a missing draft rather than treating it as corrupt', () => {
    expect(loadDraft()).toEqual({ resume: null, status: 'missing', preserved: false })
  })

  it('quarantines an unreadable draft instead of leaving it to be overwritten', () => {
    window.localStorage.setItem('cvembed:draft', '{"education":{}}')

    const result = loadDraft()
    expect(result.resume).toBeNull()
    expect(result.status).toBe('unreadable')
    expect(result.preserved).toBe(true)
    // The original bytes survive under the quarantine key.
    expect(window.localStorage.getItem('cvembed:draft:unreadable')).toBe('{"education":{}}')
  })

  it('reads the session draft when it is newer, as it is after local storage fills up', () => {
    const stale = createEmptyResume()
    stale.basics.name = 'Before storage filled up'
    stale.meta.updatedAt = '2026-01-01T00:00:00.000Z'
    window.localStorage.setItem('cvembed:draft', JSON.stringify(stale))
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    const latest = createEmptyResume()
    latest.basics.name = 'An hour later'
    latest.meta.updatedAt = '2026-01-01T01:00:00.000Z'

    expect(saveDraft(latest)).toBe('session')
    expect(loadDraft().resume?.basics.name).toBe('An hour later')
  })

  it('drops the session copy once local storage works again', () => {
    window.sessionStorage.setItem('cvembed:draft', JSON.stringify(createEmptyResume()))
    saveDraft(createEmptyResume())
    expect(window.sessionStorage.getItem('cvembed:draft')).toBeNull()
  })

  it('keeps every distinct unreadable draft, not only the first', () => {
    window.localStorage.setItem('cvembed:draft', 'first broken payload')
    loadDraft()
    window.localStorage.setItem('cvembed:draft', 'second broken payload')
    expect(loadDraft().preserved).toBe(true)

    const keys = Array.from({ length: window.localStorage.length }, (_, index) => window.localStorage.key(index) ?? '')
    const kept = keys
      .filter((key) => key.startsWith('cvembed:draft:unreadable'))
      .map((key) => window.localStorage.getItem(key))
    expect(kept.sort()).toEqual(['first broken payload', 'second broken payload'])
  })

  it('leaves an unreadable draft in place when it cannot be moved aside', () => {
    window.localStorage.setItem('cvembed:draft', 'broken payload')
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })

    expect(loadDraft()).toEqual({ resume: null, status: 'unreadable', preserved: false })
    expect(window.localStorage.getItem('cvembed:draft')).toBe('broken payload')
  })

  it('backs up a CV without touching the draft', () => {
    const resume = createEmptyResume()
    resume.basics.name = 'Replaced User'
    expect(backupDraft(resume)).toBe(true)
    expect(window.localStorage.getItem('cvembed:draft:previous')).toContain('Replaced User')
    expect(window.localStorage.getItem('cvembed:draft')).toBeNull()
  })

  it('reports drafts saved by another tab and ignores everything else', () => {
    const target = new EventTarget()
    Object.assign(window, {
      addEventListener: target.addEventListener.bind(target),
      removeEventListener: target.removeEventListener.bind(target),
    })
    const seen: string[] = []
    const stop = onDraftSavedElsewhere((resume) => seen.push(resume.basics.name))
    const emit = (key: string, newValue: string | null) =>
      target.dispatchEvent(Object.assign(new Event('storage'), { key, newValue, storageArea: window.localStorage }))
    const other = createEmptyResume()
    other.basics.name = 'Other tab'

    emit('unrelated', JSON.stringify(other))
    emit('cvembed:draft', null)
    emit('cvembed:draft', 'broken')
    emit('cvembed:draft', JSON.stringify(other))
    stop()
    emit('cvembed:draft', JSON.stringify(other))

    expect(seen).toEqual(['Other tab'])
  })

  it('treats a draft written by a different schema version as unreadable', () => {
    const future = { ...createEmptyResume(), meta: { ...createEmptyResume().meta, version: '99.0' } }
    window.localStorage.setItem('cvembed:draft', JSON.stringify(future))

    expect(loadDraft().status).toBe('unreadable')
    expect(window.localStorage.getItem('cvembed:draft:unreadable')).toContain('99.0')
  })

  it('still reads a valid legacy draft that normalizes cleanly', () => {
    const legacy = { ...createEmptyResume(), legacyOnlyField: 'x' }
    window.localStorage.setItem('cvembed:draft', JSON.stringify(legacy))

    expect(loadDraft().status).toBe('ok')
  })
})
