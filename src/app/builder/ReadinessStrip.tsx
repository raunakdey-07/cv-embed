import { useCallback, useMemo, useState } from 'react'
import { IconAlertTriangle, IconCheck } from '../../components/ui/Icons'
import { isBlankResume } from '../../lib/contentChecks'
import type { BuilderSectionId } from '../../lib/nextAction'
import { measureReadiness } from '../../lib/readiness'
import type { Resume, ValidationResult } from '../../types/resume'
import { SECTION_LABELS } from './sections'
import { useDismiss } from './useDismiss'

interface ReadinessStripProps {
  resume: Resume
  validation: ValidationResult
  nextSection: BuilderSectionId | null
  onFixNext: () => void
}

/** How complete the CV is, and the next thing to fix. */
export function ReadinessStrip({ resume, validation, nextSection: nextActionSection, onFixNext }: ReadinessStripProps) {
  const [openPopover, setOpenPopover] = useState<'info' | 'fixNext' | 'clean' | null>(null)
  const popoverZoneRef = useDismiss<HTMLDivElement>(openPopover !== null, useCallback(() => setOpenPopover(null), []))
  const isEmptyResume = useMemo(() => isBlankResume(resume), [resume])
  const completion = useMemo(() => measureReadiness(resume), [resume])

  const issueSummary = useMemo(() => {
    const errorCount = validation.errors.length
    const warningCount = validation.warnings.length
    const total = errorCount + warningCount
    const severity: 'clean' | 'warnings' | 'errors' = errorCount > 0 ? 'errors' : warningCount > 0 ? 'warnings' : 'clean'
    const label = total === 0 ? 'Clean' : `${errorCount}E / ${warningCount}W`
    const details = [
      ...validation.errors.slice(0, 2).map((value) => `Error: ${value}`),
      ...validation.warnings.slice(0, 2).map((value) => `Warning: ${value}`),
    ]
    return {
      total,
      label,
      severity,
      title: details.length > 0 ? details.join('\n') : 'No validation issues',
    }
  }, [validation.errors, validation.warnings])

  const fixNextTooltipText = useMemo(() => {
    const firstIssue = validation.errors[0] ?? validation.warnings[0]
    if (nextActionSection && firstIssue) {
      return `Next: ${firstIssue}`
    }
    if (nextActionSection) {
      return `Next action: complete ${SECTION_LABELS[nextActionSection]} first.`
    }
    return 'Next action: fix the listed validation issue.'
  }, [nextActionSection, validation.errors, validation.warnings])

  return (
    <div className="completion-strip" ref={popoverZoneRef} title="Readiness based on section coverage, essentials, and validation state">
      <div className="completion-head">
        <div className="completion-title-group">
          <div className="completion-title-row">
            <span className="completion-title">Resume Readiness</span>
            <span className="completion-inline-tools">
              <span
                className={`completion-info-wrap${openPopover === 'info' ? ' is-open' : ''}`}
              >
                <button
                  type="button"
                  className="completion-info-btn"
                  aria-label="Resume Readiness details"
                  aria-describedby="readiness-details"
                  aria-expanded={openPopover === 'info'}
                  onClick={() => setOpenPopover((p) => (p === 'info' ? null : 'info'))}
                >i</button>
                {/* Revealed on hover and on focus as well as on click, so it
                    is described by its trigger rather than hidden while
                    visible. These are static explanations, not transient
                    tooltips, so they stay in the accessibility tree. */}
                <span id="readiness-details" className="completion-pill-popover completion-info-popover">
                  {completion.done}/{completion.total} sections complete • Essentials {completion.essentialsDone}/{completion.essentialsTotal}
                </span>
              </span>
            </span>
          </div>
        </div>
        <div className="completion-head-right">
          {issueSummary.total > 0 ? (
            <div
              className={`completion-pill-wrap${openPopover === 'fixNext' ? ' is-open' : ''}`}
            >
              <button
                type="button"
                className={`completion-pill completion-pill-action completion-pill-compact ${issueSummary.severity === 'errors' ? 'error' : 'warn'}`}
                title="Jump to first essentials gap or issue (Ctrl/Cmd+Shift+J)"
                aria-label={`Fix next issue: ${issueSummary.label}`}
                aria-describedby="fix-next-details"
                aria-expanded={openPopover === 'fixNext'}
                onClick={() => {
                  if (openPopover === 'fixNext') {
                    onFixNext()
                    setOpenPopover(null)
                  } else {
                    setOpenPopover('fixNext')
                  }
                }}
              >
                <IconAlertTriangle size={10} /> {issueSummary.label}
              </button>
              <div id="fix-next-details" className="completion-pill-popover">
                {fixNextTooltipText}
              </div>
            </div>
          ) : (
            <div
              className={`completion-pill-wrap${openPopover === 'clean' ? ' is-open' : ''}`}
            >
              <button
                type="button"
                className="completion-pill completion-pill-compact ok"
                aria-label="Clean, no validation issues"
                aria-describedby="clean-details"
                aria-expanded={openPopover === 'clean'}
                onClick={() => setOpenPopover((p) => (p === 'clean' ? null : 'clean'))}
              >
                <IconCheck size={10} /> Clean
              </button>
              <div id="clean-details" className="completion-pill-popover">
                No validation issues right now. Review the exported PDF before sending it.
              </div>
            </div>
          )}
          <span className="completion-value">{completion.percent}%</span>
        </div>
      </div>
      <div className="completion-track" aria-hidden>
        <span className="completion-fill" style={{ width: `${completion.percent}%` }} />
      </div>
      {isEmptyResume ? <p className="completion-empty-note">Add your name and contact details to begin.</p> : null}
    </div>
  )
}
