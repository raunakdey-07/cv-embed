import { useCallback, useEffect, useState } from 'react'
import { TemplateRenderer } from '../../components/templates/TemplateRenderer'
import { IconBraces, IconChevronDown, IconDownload, IconEye, IconFileText, IconUpload } from '../../components/ui/Icons'
import type { Resume } from '../../types/resume'
import { useDismiss } from './useDismiss'
import type { SaveState } from './useDraft'
import type { useExports } from './useExports'
import type { usePageCount } from './usePageCount'

function formatRelativeTime(from: number, to: number): string {
  const seconds = Math.max(0, Math.floor((to - from) / 1000))
  if (seconds < 5) return 'just now'
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

/** Announced to screen readers when the state changes. */
const SAVE_ANNOUNCEMENT: Record<SaveState, string> = {
  saving: 'Saving draft',
  saved: 'Draft saved',
  session: 'Draft saved in this tab only',
  held: 'Draft not saved yet',
  error: 'Draft not saved',
}

interface PreviewPaneProps {
  resume: Resume
  animate: boolean
  pageCount: ReturnType<typeof usePageCount>
  saveState: SaveState
  savedAt: number
  qualityScore: number
  exportOpen: boolean
  onExportOpenChange: (open: boolean) => void
  exports: ReturnType<typeof useExports>
  onImport: () => void
}

/** The finished CV, its save and page status, and the export menu. */
export function PreviewPane({
  resume, animate, pageCount, saveState, savedAt, qualityScore, exportOpen, onExportOpenChange, exports, onImport,
}: PreviewPaneProps) {
  const [scoreOpen, setScoreOpen] = useState(false)
  const [relativeNow, setRelativeNow] = useState(() => Date.now())
  const exportRef = useDismiss<HTMLDivElement>(exportOpen, useCallback(() => onExportOpenChange(false), [onExportOpenChange]))
  const scoreZoneRef = useDismiss<HTMLDivElement>(scoreOpen, useCallback(() => setScoreOpen(false), []))
  const pageIndicator = pageCount.indicator

  useEffect(() => {
    const timer = window.setInterval(() => setRelativeNow(Date.now()), 15000)
    return () => window.clearInterval(timer)
  }, [])

  const qualityScoreLabel = `Quality: ${qualityScore}/100`

  const saveStatusText = saveState === 'saving'
    ? 'Saving draft…'
    : saveState === 'error'
      ? 'Draft not saved'
      : saveState === 'held'
        ? 'Not saved yet'
        : saveState === 'session'
          ? 'Saved in this tab only'
          : `Saved ${formatRelativeTime(savedAt, relativeNow)}`

  return (
    <section className={`right-pane panel ${animate ? 'mobile-pane-enter' : ''}`}>
      <div className="preview-head">
        <div className="preview-head-main">
          <IconEye size={16} />
          <span className="section-title">Preview</span>
          {pageIndicator ? (
            <span
              className={`page-indicator${pageCount.isEstimating ? ' estimating' : ''}`}
              title={pageIndicator.title}
            >
              {pageIndicator.text}
            </span>
          ) : null}
          {/* The relative time ticks every 15 seconds, so putting the whole string in a
              live region re-announced "Saved 4m ago" indefinitely and buried
              the state changes that matter. The live region carries the state
              transition only; the timestamp is for sight. */}
          <span className={`save-indicator ${saveState}`} title="Draft status">
            <span role="status" aria-live="polite" className="save-state">
              {SAVE_ANNOUNCEMENT[saveState]}
            </span>
            <span aria-hidden="true">{saveStatusText}</span>
          </span>
        </div>
        <div className="preview-head-actions">
          <div className="toolbar-strip toolbar-strip-right">
            <button type="button" className="tool-btn" title="Import resume JSON" aria-label="Import resume JSON" onClick={onImport}><IconUpload size={14} /></button>
            <div className="export-menu" ref={exportRef}>
              <button type="button" className="tool-btn" title="Export resume" aria-label="Export resume" aria-expanded={exportOpen} onClick={() => onExportOpenChange(!exportOpen)} disabled={exports.busy}>
                <IconDownload size={14} /><IconChevronDown size={10} />
              </button>
              {exportOpen ? (
                <div className="export-dropdown">
                  <button type="button" disabled={exports.busy} onClick={async () => { await exports.onDownloadPdf(); onExportOpenChange(false) }}><IconFileText size={14} /> PDF</button>
                  <button type="button" disabled={exports.busy} onClick={async () => { await exports.onDownloadDocx(); onExportOpenChange(false) }}><IconFileText size={14} /> DOCX</button>
                  <button type="button" onClick={() => { exports.onDownloadJson(); onExportOpenChange(false) }}><IconBraces size={14} /> JSON</button>
                </div>
              ) : null}
            </div>
            <div
              className={`score-hover-wrap${scoreOpen ? ' is-open' : ''}`}
              ref={scoreZoneRef}
            >
              <button
                type="button"
                className="score-pill"
                title={qualityScoreLabel}
                aria-label={qualityScoreLabel}
                aria-describedby="scoring-rubric"
                aria-expanded={scoreOpen}
                onClick={() => setScoreOpen((open) => !open)}
              >
                {qualityScoreLabel}
              </button>
              <div id="scoring-rubric" className="score-help-popover">
                <p className="score-help-title">Scoring Rubric</p>
                <ul>
                  <li><strong>Quality:</strong> starts at 100 and deducts for errors and warnings</li>
                  <li><strong>Completeness:</strong> shown in the readiness strip above</li>
                  <li><strong>Tip:</strong> use readiness to track section progress</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="resume-preview-canvas">
        <TemplateRenderer resume={resume} />
      </div>
    </section>
  )
}
