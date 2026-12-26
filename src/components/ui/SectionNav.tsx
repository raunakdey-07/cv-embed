import { useEffect, useRef, type ReactNode } from 'react'
import { IconChevronDown, IconPaintbrush, IconSliders } from '../ui/Icons'
import type { DocumentOptions, ResumeSectionKey } from '../../types/resume'

type Sheet = 'organize' | 'format'

interface SectionNavProps {
  sections: Array<{ id: string; label: string; active: boolean }>
  showSections: DocumentOptions['showSections']
  sectionOrder: ResumeSectionKey[]
  openSheet: Sheet | null
  onOpenSheet: (sheet: Sheet | null) => void
  onToggleSection: (sectionId: ResumeSectionKey) => void
  onMoveSection: (sectionId: ResumeSectionKey, direction: -1 | 1) => void
  onSelect: (id: string) => void
  /** The formatting controls, shown in their own sheet. */
  formatSheet: ReactNode
}

const ORDER_LABELS: Record<ResumeSectionKey, string> = {
  summary: 'Summary',
  education: 'Education',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  certifications: 'Certifications',
  accomplishments: 'Accomplishments',
  activities: 'Activities',
  volunteering: 'Volunteering',
  publications: 'Publications',
}

/** Tabs for the sections, and the sheets for formatting and for order. */
export function SectionNav({
  sections, showSections, sectionOrder, openSheet, onOpenSheet, onToggleSection, onMoveSection, onSelect, formatSheet,
}: SectionNavProps) {
  const rootRef = useRef<HTMLElement>(null)
  const tabsRef = useRef<HTMLDivElement>(null)
  const organizeBtnRef = useRef<HTMLButtonElement>(null)
  const formatBtnRef = useRef<HTMLButtonElement>(null)
  const organizeOpen = openSheet === 'organize'
  const formatOpen = openSheet === 'format'
  const toggle = (sheet: Sheet) => onOpenSheet(openSheet === sheet ? null : sheet)

  // Close open sheets on outside click or Escape.
  useEffect(() => {
    if (!openSheet) return
    const onMouseDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) onOpenSheet(null)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      // A closing sheet unmounts whatever the user had focused inside it, so
      // focus would fall to <body> and the next Tab would restart from the top
      // of the document. Hand it back to the button that opened it.
      const opener = openSheet === 'organize' ? organizeBtnRef : formatBtnRef
      onOpenSheet(null)
      opener.current?.focus()
    }
    document.addEventListener('mousedown', onMouseDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onOpenSheet, openSheet])

  // Keep the highlighted tab in the visible part of a row that scrolls sideways.
  // Not scrollIntoView, which would also move the page. And never during a press:
  // the tab would slide away from under the finger, and the click would be lost.
  const isPressed = useRef(false)
  useEffect(() => {
    const release = () => { isPressed.current = false }
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    return () => {
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
    }
  }, [])
  const activeId = sections.find((section) => section.active)?.id
  useEffect(() => {
    const row = tabsRef.current
    const tab = row?.querySelector<HTMLElement>('.nav-tab.active')
    if (!row || !tab || isPressed.current) return
    row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2 })
  }, [activeId])

  return (
    <nav className="section-nav" ref={rootRef} aria-label="Resume sections">
      <div className="section-nav-tabs" ref={tabsRef} onPointerDown={() => { isPressed.current = true }}>
        {sections.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`nav-tab ${s.active ? 'active' : ''}`}
            aria-current={s.active ? 'location' : undefined}
            onClick={() => onSelect(s.id)}
          >
            <span>{s.label}</span>
          </button>
        ))}
      </div>
      <div className="organize-wrap">
        <button
          type="button"
          ref={formatBtnRef}
          className={`organize-btn format-btn ${formatOpen ? 'active' : ''}`}
          title="Format"
          aria-label="Format"
          aria-expanded={formatOpen}
          onClick={() => toggle('format')}
        >
          <IconPaintbrush size={14} />
          <span>Format</span>
          <IconChevronDown size={9} />
        </button>
        {formatOpen ? (
          <div className="organize-sheet format-sheet" role="group" aria-label="Formatting">
            <p className="organize-sheet-title">Formatting</p>
            {formatSheet}
          </div>
        ) : null}
      </div>
      <div className="organize-wrap">
        <button
          type="button"
          ref={organizeBtnRef}
          className={`organize-btn organize-sections-btn ${organizeOpen ? 'active' : ''}`}
          title="Organize sections"
          aria-label="Organize sections"
          aria-expanded={organizeOpen}
          onClick={() => toggle('organize')}
        >
          <IconSliders size={14} />
          <span>Sections</span>
          <IconChevronDown size={9} />
        </button>
        {organizeOpen ? (
          <div className="organize-sheet" role="group" aria-label="Visibility and order">
            <p className="organize-sheet-title">Visibility &amp; Order</p>
            <div className="order-list">
              {sectionOrder.map((sectionId, index) => (
                <div className="order-item" key={sectionId}>
                  <label className="order-toggle">
                    <input
                      type="checkbox"
                      checked={showSections[sectionId]}
                      onChange={() => onToggleSection(sectionId)}
                    />
                    <span>{ORDER_LABELS[sectionId]}</span>
                  </label>
                  <div className="order-actions">
                    <button
                      type="button"
                      className="order-btn"
                      aria-label={`Move ${ORDER_LABELS[sectionId]} up`}
                      onClick={() => onMoveSection(sectionId, -1)}
                      disabled={index === 0}
                      title="Move up"
                    >↑</button>
                    <button
                      type="button"
                      className="order-btn"
                      aria-label={`Move ${ORDER_LABELS[sectionId]} down`}
                      onClick={() => onMoveSection(sectionId, 1)}
                      disabled={index === sectionOrder.length - 1}
                      title="Move down"
                    >↓</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </nav>
  )
}
