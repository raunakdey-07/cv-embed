import { useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { CvPage } from '../../components/templates/CvPage'
import { IconPaintbrush } from '../../components/ui/Icons'
import { isBlankResume } from '../../lib/contentChecks'
import type { Resume } from '../../types/resume'

/** Close to the text size of the form. */
const READING_ZOOM = 1

interface PreviewPaneProps {
  resume: Resume
  /** The preview has the screen to itself, and the form is in another view. */
  isNarrow: boolean
  formatSheet: ReactNode
  formatOpen: boolean
  onFormatOpenChange: (open: boolean) => void
}

/** The finished CV on its A4 pages, exactly as the PDF will be. */
export function PreviewPane({ resume, isNarrow, formatSheet, formatOpen, onFormatOpenChange }: PreviewPaneProps) {
  const deskRef = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState(1)
  const [reading, setReading] = useState(false)
  const zoomed = isNarrow && reading
  const isBlank = isBlankResume(resume)

  const setZoom = (next: boolean, at = { x: 0, y: 0 }) => {
    setReading(next)
    window.getSelection()?.removeAllRanges()
    // Lands on the lines that were tapped, from their beginning. Only a tap on
    // the far side, where the dates are, shows that side.
    requestAnimationFrame(() => {
      const desk = deskRef.current
      const page = desk?.querySelector('.cv-pages-size')?.getBoundingClientRect()
      if (!desk || !page) return
      desk.scrollLeft = next && at.x > 0.7 ? page.width : 0
      window.scrollTo({ top: window.scrollY + page.top + at.y * page.height - (next ? window.innerHeight / 2 : 120), behavior: 'instant' })
    })
  }

  const onDoubleClick = (event: MouseEvent) => {
    const page = deskRef.current?.querySelector('.cv-pages-size')?.getBoundingClientRect()
    if (!isNarrow || !page) return
    setZoom(!zoomed, { x: (event.clientX - page.left) / page.width, y: (event.clientY - page.top) / page.height })
  }

  return (
    <section className={`right-pane panel ${isNarrow ? 'mobile-pane-enter' : ''}`} aria-label="Preview">
      <div className="preview-head">
        <h2 className="section-title">Preview</h2>
        <span className="page-indicator">{isBlank ? '' : `${pages === 1 ? '1 page' : `${pages} pages`}, A4`}</span>
        {isNarrow ? (
          <>
            <div className="zoom-switch" role="group" aria-label="Preview size">
              <button type="button" aria-pressed={!zoomed} onClick={() => setZoom(false)}>Page</button>
              <button type="button" aria-pressed={zoomed} onClick={() => setZoom(true)}>Read</button>
            </div>
            <button type="button" className="icon-btn preview-format" aria-label="Format" aria-expanded={formatOpen} onClick={() => onFormatOpenChange(!formatOpen)}>
              <IconPaintbrush size={17} />
            </button>
          </>
        ) : null}
      </div>
      <div ref={deskRef} className={`resume-preview-canvas ${zoomed ? 'is-zoomed' : ''}`} onDoubleClick={onDoubleClick}>
        <CvPage resume={resume} zoom={zoomed ? READING_ZOOM : 'fit'} onPageCount={setPages} />
        {isBlank ? <p className="preview-empty">Your CV appears here as you type.</p> : null}
      </div>
      {isNarrow && formatOpen ? (
        <div className="preview-format-sheet" role="dialog" aria-label="Format">
          <div className="preview-format-head">
            <p className="organize-sheet-title">Format</p>
            <button type="button" className="notice-action" onClick={() => onFormatOpenChange(false)}>Done</button>
          </div>
          {formatSheet}
        </div>
      ) : null}
    </section>
  )
}
