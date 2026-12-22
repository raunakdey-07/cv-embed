import { useEffect, useRef, useState } from 'react'
import { isBlankResume } from '../../lib/contentChecks'
import { resolvePageCountIndicator, UNMEASURED_PAGE_COUNT } from '../../lib/pageCount'
import type { Resume } from '../../types/resume'

/** Long enough for the menu that asked for the count to appear first. */
const START_DELAY_MS = 80

/**
 * Counts the PDF pages of a CV once `wanted` becomes true.
 *
 * Counting loads the PDF engine, so callers ask for it only when someone is
 * about to export or share. A count belongs to the exact CV it was taken from:
 * any edit makes it disappear instead of describing an older version.
 */
export function usePageCount(resume: Resume, wanted: boolean) {
  const [measured, setMeasured] = useState<{ resume: Resume; pages: number } | null>(null)
  const latestRef = useRef(resume)
  const countingRef = useRef<Resume | null>(null)

  useEffect(() => {
    latestRef.current = resume
  }, [resume])

  const isMeasured = measured?.resume === resume
  const isEstimating = wanted && !isMeasured && !isBlankResume(resume)

  useEffect(() => {
    if (!isEstimating) return
    const timer = window.setTimeout(async () => {
      if (countingRef.current === resume) return
      countingRef.current = resume
      let pages = UNMEASURED_PAGE_COUNT
      try {
        const { countPdfPages } = await import('../../pdf/pdfRenderer')
        pages = await countPdfPages(resume)
      } catch {
        // No count is better than a wrong one. Exporting reports its own errors.
      }
      if (countingRef.current === resume) countingRef.current = null
      if (latestRef.current === resume) setMeasured({ resume, pages })
    }, START_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [resume, isEstimating])

  return {
    indicator: resolvePageCountIndicator(isMeasured ? measured.pages : UNMEASURED_PAGE_COUNT, {
      isEstimating,
      isStale: isEstimating,
    }),
    isEstimating,
  }
}
