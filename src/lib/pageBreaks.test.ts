import { describe, expect, it } from 'vitest'
import { placeOnPages } from './pageBreaks'

const page = { height: 100, padding: 10, gap: 5 }

describe('placeOnPages', () => {
  it('leaves everything alone on one page', () => {
    expect(placeOnPages([{ top: 10, bottom: 50 }, { top: 50, bottom: 90 }], page)).toEqual({ pushes: [0, 0], pages: 1 })
    expect(placeOnPages([], page)).toEqual({ pushes: [], pages: 1 })
  })

  it('moves a part that would be cut to the top of the next page, and all that follows with it', () => {
    const blocks = [{ top: 10, bottom: 70 }, { top: 70, bottom: 95 }, { top: 95, bottom: 120 }]
    // Page two starts at 105, and its margin ends at 115.
    expect(placeOnPages(blocks, page)).toEqual({ pushes: [0, 45, 0], pages: 2 })
  })

  it('does not start a page for half a pixel, or for a part taller than a page', () => {
    expect(placeOnPages([{ top: 10, bottom: 90.4 }], page).pages).toBe(1)
    expect(placeOnPages([{ top: 10, bottom: 300 }], page)).toEqual({ pushes: [0], pages: 1 })
  })
})
