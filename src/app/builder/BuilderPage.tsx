import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { AccomplishmentsSection } from '../../components/sections/Accomplishments'
import { ActivitiesSection } from '../../components/sections/Activities'
import { BasicsSection } from '../../components/sections/Basics'
import { CertificationsSection } from '../../components/sections/Certifications'
import { DocumentOptionsSection } from '../../components/sections/DocumentOptions'
import { EducationSection } from '../../components/sections/Education'
import { ExperienceSection } from '../../components/sections/Experience'
import { PublicationsSection } from '../../components/sections/Publications'
import { ProjectsSection } from '../../components/sections/Projects'
import { SkillsSection } from '../../components/sections/Skills'
import { SummarySection } from '../../components/sections/Summary'
import { VolunteeringSection } from '../../components/sections/Volunteering'
import { TemplateRenderer } from '../../components/templates/TemplateRenderer'
import { SectionNav, type NavSection } from '../../components/ui/SectionNav'
import { getOrderedSectionIds } from '../../lib/contentChecks'
import { resolveNextActionSection, type BuilderSectionId } from '../../lib/nextAction'
import { measureReadiness } from '../../lib/readiness'
import { MAX_PORTABLE_PAYLOAD_CHARS, normalizeResume } from '../../lib/utils'
import { validateResume } from '../../schema/validators'
import type { DocumentOptions, ResumeSectionKey } from '../../types/resume'
import { EmbedPanel } from './EmbedPanel'
import { PreviewPane } from './PreviewPane'
import { ReadinessStrip } from './ReadinessStrip'
import { getSectionFromIssue, SECTION_NAV, type SectionId } from './sections'
import { useDraft } from './useDraft'
import { useExports } from './useExports'
import { useIsPrinting } from './useIsPrinting'
import { useMediaQuery } from './useMediaQuery'
import { useNotice } from './useNotice'
import { usePageCount } from './usePageCount'

function getScrollBehavior(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
}

export function BuilderPage() {
  const fileRef = useRef<HTMLInputElement>(null)
  const draft = useDraft()
  const { resume, setResume, saveState, savedAt, draftStatus, draftPreserved } = draft
  const [embedOpen, setEmbedOpen] = useState(false)
  const { notice, showNotice } = useNotice()
  const [activeSection, setActiveSection] = useState<SectionId>('basics')
  const [exportOpen, setExportOpen] = useState(false)
  const [organizeOpen, setOrganizeOpen] = useState(false)
  const [formatOpen, setFormatOpen] = useState(false)
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit')
  const isMobileLayout = useMediaQuery('(max-width: 900px)')


  useEffect(() => {
    const url = new URL(window.location.href)
    if (url.hash.includes('data=')) {
      url.hash = ''
      window.history.replaceState(null, '', `${url.pathname}${url.search}`)
    }
  }, [])

  useEffect(() => {
    if (draftStatus !== 'unreadable') return
    showNotice(
      draftPreserved
        ? 'Your saved CV could not be read and was not overwritten. A copy of the unreadable data was kept in this browser.'
        : 'Your saved CV could not be read. It was not overwritten.',
      'error',
    )
  }, [draftStatus, draftPreserved, showNotice])

  const isPrinting = useIsPrinting()

  // Counting pages loads the PDF engine, so it waits for a sign that someone is
  // about to export or share.
  const pageCount = usePageCount(resume, exportOpen || embedOpen)

  const validation = useMemo(() => validateResume(resume), [resume])

  const nextIssueSection = useMemo((): BuilderSectionId | null => {
    const issue = validation.errors[0] ?? validation.warnings[0]
    return issue ? getSectionFromIssue(issue) : null
  }, [validation.errors, validation.warnings])

  const completion = useMemo(() => measureReadiness(resume), [resume])

  const nextActionSection = useMemo((): BuilderSectionId | null => {
    return resolveNextActionSection(completion.firstMissingEssentialSection, nextIssueSection)
  }, [completion.firstMissingEssentialSection, nextIssueSection])

  const onImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > MAX_PORTABLE_PAYLOAD_CHARS) {
      showNotice('Import failed. Choose a CV-Embed JSON file smaller than 1 MB.', 'error')
      return
    }

    try {
      const next = normalizeResume(JSON.parse(await file.text()) as unknown)
      draft.replaceWith(next)
      setEmbedOpen(false)
      showNotice('Resume imported.')
    } catch {
      showNotice('Import failed. Choose a valid CV-Embed JSON export.', 'error')
    }
  }

  const toggleEmbed = useCallback(() => setEmbedOpen((open) => !open), [])

  // Header "Embed" button toggles the panel (App dispatches this event).
  useEffect(() => {
    window.addEventListener('cvembed:toggle-embed', toggleEmbed)
    return () => window.removeEventListener('cvembed:toggle-embed', toggleEmbed)
  }, [toggleEmbed])

  useEffect(() => {
    const handler = () => fileRef.current?.click()
    window.addEventListener('cvembed:import-json', handler)
    return () => window.removeEventListener('cvembed:import-json', handler)
  }, [])

  const exports = useExports(resume, showNotice)
  const { busy, onDownloadPdf } = exports

  const copyTo = useCallback(async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      showNotice(`${label} copied.`)
    } catch {
      showNotice(`Could not copy ${label}.`, 'error')
    }
  }, [showNotice])

  const scrollTo = (id: SectionId) => {
    // Hidden sections have no panel to scroll to.
    if (id !== 'document-options' && !resume.meta.documentOptions.showSections[id as ResumeSectionKey]) return
    setActiveSection(id)
    if (isMobileLayout) setMobileView('edit')
    // Move focus into the section as well as scrolling to it. Without this a
    // keyboard user who activates a nav tab is still standing on the tab, and
    // the next Tab goes to the following tab rather than into the section they
    // just chose. Same pattern as jumpToFirstIssue.
    requestAnimationFrame(() => {
      const target = document.getElementById(`section-${id}`)
      target?.scrollIntoView({ behavior: getScrollBehavior(), block: 'nearest' })
      const field = target?.querySelector<HTMLElement>('input, textarea, select')
      ;(field ?? target)?.focus({ preventScroll: true })
    })
  }

  const sectionCls = (id: SectionId) =>
    `section-shell ${activeSection === id ? 'is-active' : ''}`

  const toggleSectionVisibility = useCallback((sectionId: keyof DocumentOptions['showSections']) => {
    setResume((p) => ({
      ...p,
      meta: {
        ...p.meta,
        documentOptions: {
          ...p.meta.documentOptions,
          showSections: {
            ...p.meta.documentOptions.showSections,
            [sectionId]: !p.meta.documentOptions.showSections[sectionId],
          },
        },
      },
    }))
  }, [setResume])

  const moveSectionOrder = useCallback((sectionId: keyof DocumentOptions['showSections'], direction: -1 | 1) => {
    setResume((p) => {
      const order = p.meta.documentOptions.sectionOrder
      const currentIndex = order.indexOf(sectionId)
      const targetIndex = currentIndex + direction
      if (currentIndex === -1 || targetIndex < 0 || targetIndex >= order.length) return p

      const next = [...order]
      const [picked] = next.splice(currentIndex, 1)
      next.splice(targetIndex, 0, picked)
      return {
        ...p,
        meta: {
          ...p.meta,
          documentOptions: {
            ...p.meta.documentOptions,
            sectionOrder: next,
          },
        },
      }
    })
  }, [setResume])

  // The nav strip follows the configured section order, the same as the form
  // panels, the preview, and every export. Basics and Format are editor chrome
  // rather than resume sections, so they stay pinned at the front.
  const navSections: NavSection[] = useMemo(() => {
    const meta = new Map(SECTION_NAV.map((s) => [s.id, s]))
    const leading = (['basics', 'document-options'] as SectionId[]).filter((id) => meta.has(id))
    const ordered = getOrderedSectionIds(resume).filter((id) => meta.has(id))
    return [...leading, ...ordered].map((id) => ({
      id,
      label: meta.get(id)!.label,
      active: activeSection === id,
      hidden: id !== 'document-options' && !resume.meta.documentOptions.showSections[id as ResumeSectionKey],
    }))
  }, [activeSection, resume])

  // Only render editor panels for sections enabled in the resume; hidden
  // sections drop out of the nav too so the editing flow matches the output.
  const visibleNavSections = navSections.filter((s) => !s.hidden)

  // Form panels follow sectionOrder so editing order matches nav/preview/export.
  const orderedFormSections = useMemo(() => {
    const options = resume.meta.documentOptions
    const order = getOrderedSectionIds(resume)

    const nodes: Partial<Record<ResumeSectionKey, React.ReactNode>> = {
      education: <EducationSection education={resume.education} onChange={(education) => setResume((p) => ({ ...p, education }))} />,
      experience: <ExperienceSection experience={resume.experience} onChange={(experience) => setResume((p) => ({ ...p, experience }))} />,
      projects: <ProjectsSection projects={resume.projects} onChange={(projects) => setResume((p) => ({ ...p, projects }))} />,
      skills: <SkillsSection skills={resume.skills} onChange={(skills) => setResume((p) => ({ ...p, skills }))} />,
      certifications: <CertificationsSection certifications={resume.certifications} onChange={(certifications) => setResume((p) => ({ ...p, certifications }))} />,
      accomplishments: <AccomplishmentsSection accomplishments={resume.accomplishments} onChange={(accomplishments) => setResume((p) => ({ ...p, accomplishments }))} />,
      activities: <ActivitiesSection activities={resume.activities} onChange={(activities) => setResume((p) => ({ ...p, activities }))} />,
      volunteering: <VolunteeringSection volunteering={resume.volunteering} onChange={(volunteering) => setResume((p) => ({ ...p, volunteering }))} />,
      publications: <PublicationsSection publications={resume.publications} onChange={(publications) => setResume((p) => ({ ...p, publications }))} />,
      summary: <SummarySection summary={resume.basics.summary} onChange={(summary) => setResume((p) => ({ ...p, basics: { ...p.basics, summary } }))} />,
    }

    return order
      .filter((key) => options.showSections[key] && nodes[key])
      .map((key) => ({ key, node: nodes[key] as React.ReactNode }))
  }, [resume, setResume])

  const jumpToFirstIssue = useCallback(() => {
    const section = nextActionSection
    if (!section) return
    if (section !== 'document-options' && !resume.meta.documentOptions.showSections[section as ResumeSectionKey]) {
      // The flagged section is hidden from the resume; nothing to fix there.
      return
    }

    setActiveSection(section)
    requestAnimationFrame(() => {
      const target = document.getElementById(`section-${section}`)
      target?.scrollIntoView({ behavior: getScrollBehavior(), block: 'nearest' })
      const field = target?.querySelector<HTMLElement>('input, textarea, select')
      ;(field ?? target)?.focus({ preventScroll: true })
    })
  }, [nextActionSection, resume.meta.documentOptions.showSections])

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const withCommand = event.metaKey || event.ctrlKey
      if (!withCommand) return

      const key = event.key.toLowerCase()

      if (key === 's' && !event.shiftKey) {
        event.preventDefault()
        if (!busy) {
          void onDownloadPdf()
        }
        return
      }

      if (event.shiftKey && key === 'e') {
        event.preventDefault()
        toggleEmbed()
        return
      }

      if (event.shiftKey && key === 'j') {
        event.preventDefault()
        jumpToFirstIssue()
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [busy, toggleEmbed, jumpToFirstIssue, onDownloadPdf])

  return (
    <main id="main-content" className={`app-main two-pane ${isMobileLayout ? 'is-mobile-layout' : ''}`}>
      {notice ? (
        <div className={`operation-notice ${notice.tone}`} role={notice.tone === 'error' ? 'alert' : 'status'}>
          {notice.message}
        </div>
      ) : null}
      {draft.incoming === 'choose' ? (
        <div className="draft-banner" role="region" aria-label="Choose which CV to keep">
          <p>This CV came from a link. Your own saved CV has not been changed, and edits here are not saved until you choose.</p>
          <div className="draft-banner-actions">
            <button type="button" className="link-button" onClick={draft.keepOwn}>Keep my CV</button>
            <button type="button" className="link-button" onClick={draft.adoptIncoming}>Use this one</button>
          </div>
        </div>
      ) : null}
      {draft.incoming === 'replaced' ? (
        <div className="draft-banner" role="status">
          <p>This CV replaced the one you had here.</p>
          <div className="draft-banner-actions">
            <button type="button" className="link-button" onClick={draft.undoReplace}>Bring my old CV back</button>
            <button type="button" className="link-button" onClick={draft.dismiss}>Dismiss</button>
          </div>
        </div>
      ) : null}
      <input ref={fileRef} type="file" accept="application/json,.json" hidden aria-label="Import resume JSON" onChange={onImportJson} />
      {isMobileLayout ? (
        <div className="mobile-view-toggle" role="group" aria-label="Builder view">
          <button
            type="button"
            aria-pressed={mobileView === 'edit'}
            className={`mobile-view-tab ${mobileView === 'edit' ? 'active' : ''}`}
            onClick={() => setMobileView('edit')}
          >
            Edit
          </button>
          <button
            type="button"
            aria-pressed={mobileView === 'preview'}
            className={`mobile-view-tab ${mobileView === 'preview' ? 'active' : ''}`}
            onClick={() => setMobileView('preview')}
          >
            Preview
          </button>
        </div>
      ) : null}

      {!isMobileLayout || mobileView === 'edit' ? (
      <section className={`left-pane ${isMobileLayout ? 'mobile-pane-enter' : ''}`}>
        <ReadinessStrip
          resume={resume}
          validation={validation}
          nextSection={nextActionSection}
          onFixNext={jumpToFirstIssue}
        />

        {embedOpen ? (
          <EmbedPanel resume={resume} onCopy={copyTo} />
        ) : null}

        <SectionNav
          sections={visibleNavSections}
          organizeOpen={organizeOpen}
          showSections={resume.meta.documentOptions.showSections}
          sectionOrder={resume.meta.documentOptions.sectionOrder}
          onToggleSection={toggleSectionVisibility}
          onMoveSection={moveSectionOrder}
          onSelect={(id) => scrollTo(id as SectionId)}
          onOrganizeToggle={() => { setOrganizeOpen((o) => !o); setFormatOpen(false) }}
          onOrganizeClose={() => setOrganizeOpen(false)}
          formatSheet={
            <DocumentOptionsSection
              options={resume.meta.documentOptions}
              template={resume.meta.template}
              onTemplateChange={(template) => setResume((p) => ({ ...p, meta: { ...p.meta, template } }))}
              onChange={(documentOptions) => setResume((p) => ({ ...p, meta: { ...p.meta, documentOptions } }))}
            />
          }
          formatOpen={formatOpen}
          onFormatToggle={() => { setFormatOpen((f) => !f); setOrganizeOpen(false) }}
          onFormatClose={() => setFormatOpen(false)}
        />

        <div id="section-basics" tabIndex={-1} className={sectionCls('basics')} onMouseDownCapture={() => setActiveSection('basics')} onFocusCapture={() => setActiveSection('basics')}
>
          <BasicsSection
            basics={resume.basics}
            linkDisplay={resume.meta.documentOptions.linkDisplay}
            onLinkDisplayChange={(linkDisplay) =>
              setResume((p) => ({
                ...p,
                meta: {
                  ...p.meta,
                  documentOptions: {
                    ...p.meta.documentOptions,
                    linkDisplay,
                  },
                },
              }))
            }
            onChange={(basics) => setResume((p) => ({ ...p, basics }))}
          />
        </div>
        {orderedFormSections.map(({ key, node }) => (
          <div
            key={key}
            id={`section-${key}`}
            tabIndex={-1}
            className={sectionCls(key as SectionId)}
            onMouseDownCapture={() => setActiveSection(key as SectionId)}
            onFocusCapture={() => setActiveSection(key as SectionId)}
          >
            {node}
          </div>
        ))}
      </section>
      ) : null}

      {!isMobileLayout || mobileView === 'preview' ? (
        <PreviewPane
          resume={resume}
          animate={isMobileLayout}
          pageCount={pageCount}
          saveState={saveState}
          savedAt={savedAt}
          qualityScore={validation.qualityScore}
          exportOpen={exportOpen}
          onExportOpenChange={setExportOpen}
          exports={exports}
          onImport={() => fileRef.current?.click()}
        />
      ) : null}
      {isPrinting ? <div className="print-sheet"><TemplateRenderer resume={resume} /></div> : null}
    </main>
  )
}
