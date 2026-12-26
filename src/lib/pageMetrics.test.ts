import { describe, expect, it } from 'vitest'
import { createDefaultDocumentOptions } from '../types/resume'
import { columnWidths, mayContinueOnNextPage, pageMetrics } from './pageMetrics'

describe('pageMetrics', () => {
  it('keeps text size, density and line height independent of each other', () => {
    const base = createDefaultDocumentOptions()
    expect(pageMetrics({ ...base, fontSize: 'small', density: 'relaxed' })).toMatchObject({ fontSize: 9, pagePadding: 28 })
    expect(pageMetrics({ ...base, fontSize: 'large', density: 'compact' })).toMatchObject({ fontSize: 11, pagePadding: 20 })
    expect(pageMetrics({ ...base, lineHeight: 'tight' })).toMatchObject({ fontSize: 10, lineHeight: 1.2 })
  })

  it('splits the page into two columns that fill it', () => {
    const [wide, narrow] = columnWidths(500, 20)
    expect(wide + narrow + 20).toBeCloseTo(500)
    expect(wide).toBeGreaterThan(narrow)
  })

  it('only lets a very long entry continue on the next page', () => {
    expect(mayContinueOnNextPage(['Short', 'Also short'])).toBe(false)
    expect(mayContinueOnNextPage(Array.from({ length: 20 }, () => 'x'.repeat(100)))).toBe(true)
  })
})
