import { useCallback, useEffect, useState } from 'react'
import type { SectionId } from './sections'

/** How far below the top a section has to start to count as the one being read. */
const READING_LINE_PX = 160

/**
 * The section someone is working in, for the highlighted tab.
 *
 * That is the one holding the cursor, as long as it is on screen. Otherwise it
 * is the last section that has scrolled past the reading line.
 */
export function useActiveSection(isShowing: boolean) {
  const [active, setActive] = useState<SectionId>('basics')

  const update = useCallback(() => {
    const sections = [...document.querySelectorAll<HTMLElement>('.section-shell')]
    const idOf = (element: Element) => element.id.replace('section-', '') as SectionId

    const focused = document.activeElement?.closest('.section-shell')
    if (focused) {
      const { top, bottom } = document.activeElement!.getBoundingClientRect()
      if (bottom > 0 && top < window.innerHeight) {
        setActive(idOf(focused))
        return
      }
    }

    const passed = sections.filter((section) => section.getBoundingClientRect().top <= READING_LINE_PX)
    const current = passed.at(-1) ?? sections[0]
    if (current) setActive(idOf(current))
  }, [])

  useEffect(() => {
    if (!isShowing) return
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    // Only a cursor that enters a section changes the answer. Pressing a tab also
    // takes the cursor out of the form, and must not move the highlight first.
    const onFocusIn = (event: FocusEvent) => {
      if ((event.target as Element).closest('.section-shell')) schedule()
    }
    window.addEventListener('scroll', schedule, { passive: true })
    document.addEventListener('focusin', onFocusIn)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      document.removeEventListener('focusin', onFocusIn)
    }
  }, [isShowing, update])

  return active
}
