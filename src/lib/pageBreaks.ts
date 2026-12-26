export interface Block {
  /** Distance from the top of the content, before any break is added. */
  top: number
  bottom: number
}

/**
 * Decides which blocks start a new page.
 *
 * `blocks` are the parts that may not be cut in half, in reading order. Returns
 * how far each one moves down so that it starts below the next page's margin,
 * and how many pages that makes.
 */
export function placeOnPages(blocks: Block[], page: { height: number; padding: number; gap: number }) {
  const { height, padding, gap } = page
  const usable = height - 2 * padding
  let pages = 1
  let moved = 0

  const pushes = blocks.map(({ top, bottom }) => {
    const pageTop = (pages - 1) * (height + gap) + padding
    const pageBottom = pageTop + usable
    // Half a pixel of rounding is not a reason to start a page. A block taller
    // than a page cannot be helped by moving it.
    const isAtTop = top + moved <= pageTop + 0.5
    if (bottom + moved <= pageBottom + 0.5 || isAtTop) return 0
    pages += 1
    const push = (pages - 1) * (height + gap) + padding - (top + moved)
    moved += push
    return push
  })
  return { pushes, pages }
}
