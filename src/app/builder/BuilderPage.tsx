import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { DocumentOptionsSection } from '../../components/sections/DocumentOptions'
import { TemplateRenderer } from '../../components/templates/TemplateRenderer'
import { AppHeader } from '../../components/ui/AppHeader'
import { IconLink, IconUpload } from '../../components/ui/Icons'
import { SectionNav } from '../../components/ui/SectionNav'
import { getOrderedSectionIds, isBlankResume } from '../../lib/contentChecks'
import { fieldForIssue } from '../../lib/issueText'
import { measureReadiness } from '../../lib/readiness'
import { discardUnreadableDrafts, readUnreadableDrafts } from '../../lib/storage'
import { MAX_PORTABLE_PAYLOAD_CHARS, normalizeResume } from '../../lib/utils'
import { validateResume } from '../../schema/validators'
import type { DocumentOptions, ResumeSectionKey } from '../../types/resume'
import { DraftBanner } from './DraftBanner'
import { EmbedDialog } from './EmbedDialog'
import { ExportMenu } from './ExportMenu'
import { NoticeArea } from './NoticeArea'
import { PreviewPane } from './PreviewPane'
import { ReadinessStrip } from './ReadinessStrip'
import { SaveStatus } from './SaveStatus'
import { SectionForms } from './SectionForms'
import { SECTION_NAV, type SectionId } from './sections'
import { useActiveSection } from './useActiveSection'
import { useDraft } from './useDraft'
import { downloadText, useExports } from './useExports'
import { useIsPrinting } from './useIsPrinting'
import { useMediaQuery } from './useMediaQuery'
import { useNotice } from './useNotice'

type View = 'edit' | 'preview'

function getScrollBehavior(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
}

export function BuilderPage() {
  const draft = useDraft()
  const { resume, setResume, draftStatus, draftPreserved } = draft
  const options = resume.meta.documentOptions
  const { notice, showNotice, dismissNotice } = useNotice()
  const exports = useExports(resume, showNotice)

  const [embedOpen, setEmbedOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [openSheet, setOpenSheet] = useState<'organize' | 'format' | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  // Below 900px the form and the preview take turns. Each keeps its own place.
  const isNarrow = useMediaQuery('(max-width: 900px)')
  const [view, setView] = useState<View>('edit')
  const scrollPositions = useRef<Record<View, number>>({ edit: 0, preview: 0 })
  const showForm = !isNarrow || view === 'edit'
  const showPreview = !isNarrow || view === 'preview'
  const activeSection = useActiveSection(showForm)
  const isPrinting = useIsPrinting()

  // Someone is about to export, so the PDF engine starts loading. If that fails,
  // pressing PDF says so.
  const isBlank = isBlankResume(resume)
  useEffect(() => {
    if (exportOpen && !isBlank) import('../../pdf/pdfRenderer').catch(() => {})
  }, [exportOpen, isBlank])

  const validation = useMemo(() => validateResume(resume), [resume])
  const readiness = useMemo(() => measureReadiness(resume), [resume])
  // What is missing altogether comes before what is wrong in the details.
  const nextIssue = validation.issues.find((issue) => issue.section === readiness.firstMissingEssentialSection)
    ?? (readiness.firstMissingEssentialSection ? undefined : validation.issues[0])
  const nextSection = readiness.firstMissingEssentialSection ?? nextIssue?.section ?? null

  // The CV is in the page now, so it does not need to stay in the address bar.
  useEffect(() => {
    const url = new URL(window.location.href)
    if (url.hash.includes('data=')) window.history.replaceState(null, '', `${url.pathname}${url.search}`)
  }, [])

  useEffect(() => {
    if (draftStatus !== 'unreadable') return
    showNotice(
      draftPreserved
        ? 'Your saved CV could not be read and was not overwritten. The old data is kept in this browser until you download it.'
        : 'Your saved CV could not be read. It was not overwritten.',
      'error',
      draftPreserved ? {
        label: 'Download the old data',
        run: () => {
          // As it was saved, even though this version cannot read it.
          downloadText(readUnreadableDrafts().join('\n\n'), 'cv-embed-old-data.txt')
          discardUnreadableDrafts()
        },
      } : undefined,
    )
  }, [draftStatus, draftPreserved, showNotice])

  const { onDownloadJson } = exports
  const saveFailed = draft.saveState === 'session' || (draft.saveState === 'error' && draftStatus !== 'unreadable')
  const downloadBackup = useEffectEvent(onDownloadJson)
  useEffect(() => {
    if (!saveFailed) return
    showNotice(
      'This browser has no room to keep your CV. It will be gone when you close this tab, unless you download a backup.',
      'error',
      { label: 'Download backup', run: () => downloadBackup() },
    )
  }, [saveFailed, showNotice])

  const changeView = useCallback((next: View) => {
    if (next === view) return
    setOpenSheet(null)
    scrollPositions.current[view] = window.scrollY
    setView(next)
  }, [view])

  useLayoutEffect(() => {
    if (isNarrow) window.scrollTo({ top: scrollPositions.current[view], behavior: 'instant' })
  }, [isNarrow, view])

  /** Opens a section and puts the cursor in it, or in one particular field. */
  const goTo = useCallback((id: SectionId, fieldName?: string | null) => {
    changeView('edit')
    requestAnimationFrame(() => {
      const section = document.getElementById(`section-${id}`)
      if (!section) return
      const named = fieldName ? document.getElementsByName(fieldName)[0] : undefined
      const field = named ?? section.querySelector<HTMLElement>('input, textarea, select')
      ;(named ?? section).scrollIntoView({ behavior: getScrollBehavior(), block: named ? 'center' : 'start' })
      // Without moving focus, a keyboard user who picks a tab is still standing
      // on the tab, and the next Tab goes to the next tab, not into the section.
      ;(field ?? section).focus({ preventScroll: true })
    })
  }, [changeView])

  const fixNext = useCallback(() => {
    if (nextSection) goTo(nextSection, nextIssue ? fieldForIssue(nextIssue.message) : null)
  }, [goTo, nextIssue, nextSection])

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (file.size > MAX_PORTABLE_PAYLOAD_CHARS) {
      showNotice('Import failed. Choose a CV-Embed JSON file smaller than 1 MB.', 'error')
      return
    }
    try {
      draft.replaceWith(normalizeResume(JSON.parse(await file.text())))
      showNotice('Resume imported.')
    } catch {
      showNotice('Import failed. Choose a valid CV-Embed JSON export.', 'error')
    }
  }

  const { busy, onDownloadPdf } = exports
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.metaKey && !event.ctrlKey) return
      const shortcut = `${event.shiftKey ? 'shift+' : ''}${event.key.toLowerCase()}`
      const actions: Record<string, () => void> = {
        's': () => { if (!busy) void onDownloadPdf() },
        'shift+e': () => setEmbedOpen(true),
        'shift+j': fixNext,
      }
      if (!(shortcut in actions)) return
      event.preventDefault()
      actions[shortcut]()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [busy, fixNext, onDownloadPdf])

  const setOptions = useCallback((change: (options: DocumentOptions) => DocumentOptions) => {
    setResume((previous) => ({
      ...previous,
      meta: { ...previous.meta, documentOptions: change(previous.meta.documentOptions) },
    }))
  }, [setResume])

  const toggleSection = (id: ResumeSectionKey) => setOptions((current) => ({
    ...current,
    showSections: { ...current.showSections, [id]: !current.showSections[id] },
  }))

  const moveSection = (id: ResumeSectionKey, direction: -1 | 1) => setOptions((current) => {
    const sectionOrder = [...current.sectionOrder]
    const from = sectionOrder.indexOf(id)
    const to = from + direction
    if (from === -1 || to < 0 || to >= sectionOrder.length) return current
    sectionOrder.splice(to, 0, ...sectionOrder.splice(from, 1))
    return { ...current, sectionOrder }
  })

  const labels = new Map(SECTION_NAV.map(({ id, label }) => [id, label]))
  const tabs = (['basics', ...getOrderedSectionIds(resume).filter((id) => options.showSections[id])] as SectionId[])
    .map((id) => ({ id, label: labels.get(id) ?? id, active: id === activeSection }))

  const formatSheet = (
    <DocumentOptionsSection
      options={options}
      template={resume.meta.template}
      onTemplateChange={(template) => setResume((previous) => ({ ...previous, meta: { ...previous.meta, template } }))}
      onChange={(next) => setOptions(() => next)}
    />
  )

  return (
    <>
      <AppHeader status={<SaveStatus state={draft.saveState} savedAt={draft.savedAt} />}>
        <button type="button" className="header-btn header-import-btn" title="Import resume JSON" aria-label="Import resume JSON" onClick={() => fileRef.current?.click()}>
          <IconUpload size={14} /><span>Import</span>
        </button>
        <button type="button" className="header-btn header-embed-btn" title="Embed resume" aria-label="Embed resume" onClick={() => setEmbedOpen(true)}>
          <IconLink size={14} /><span>Embed</span>
        </button>
        <ExportMenu exports={exports} open={exportOpen} onOpenChange={setExportOpen} />
      </AppHeader>

      <main id="main-content" className="app-main two-pane">
        <DraftBanner draft={draft} />
        <input ref={fileRef} type="file" accept="application/json,.json" hidden aria-label="Import resume JSON" onChange={(event) => void importFile(event)} />

        {showForm ? (
          <section className={`left-pane ${isNarrow ? 'mobile-pane-enter' : ''}`} aria-label="Edit">
            <ReadinessStrip
              readiness={readiness}
              validation={validation}
              nextIssue={nextIssue}
              nextSection={nextSection}
              isEmpty={isBlank}
              onFixNext={fixNext}
            />
            <SectionNav
              sections={tabs}
              showSections={options.showSections}
              sectionOrder={options.sectionOrder}
              openSheet={openSheet}
              onOpenSheet={setOpenSheet}
              onToggleSection={toggleSection}
              onMoveSection={moveSection}
              onSelect={(id) => goTo(id as SectionId)}
              formatSheet={formatSheet}
            />
            <SectionForms resume={resume} setResume={setResume} activeSection={activeSection} />
          </section>
        ) : null}

        {showPreview ? (
          <PreviewPane
            resume={resume}
            isNarrow={isNarrow}
            formatOpen={openSheet === 'format'}
            onFormatOpenChange={(open) => setOpenSheet(open ? 'format' : null)}
            formatSheet={formatSheet}
          />
        ) : null}

        {isNarrow ? (
          <div className="mobile-view-toggle" role="group" aria-label="Builder view">
            {(['edit', 'preview'] as const).map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={view === name}
                className={`mobile-view-tab ${view === name ? 'active' : ''}`}
                onClick={() => changeView(name)}
              >
                {name === 'edit' ? 'Edit' : 'Preview'}
              </button>
            ))}
          </div>
        ) : null}

        <NoticeArea notice={notice} onDismiss={dismissNotice} />
        {embedOpen ? <EmbedDialog resume={resume} onClose={() => setEmbedOpen(false)} /> : null}
        {isPrinting ? <div className="print-sheet"><TemplateRenderer resume={resume} /></div> : null}
      </main>
    </>
  )
}
