import { IconAlertTriangle, IconCheck } from '../../components/ui/Icons'
import { describeIssue } from '../../lib/issueText'
import type { BuilderSectionId } from '../../lib/nextAction'
import type { Readiness } from '../../lib/readiness'
import type { ValidationResult } from '../../types/resume'
import { SECTION_LABELS } from './sections'

interface ReadinessStripProps {
  readiness: Readiness
  validation: ValidationResult
  nextSection: BuilderSectionId | null
  isEmpty: boolean
  onFixNext: () => void
}

function count(total: number, word: string): string {
  return `${total} ${word}${total === 1 ? '' : 's'}`
}

/** How complete the CV is, and one button that goes to the next thing to fix. */
export function ReadinessStrip({ readiness, validation, nextSection, isEmpty, onFixNext }: ReadinessStripProps) {
  const { errors, warnings } = validation
  const firstIssue = errors[0] ?? warnings[0]
  const next = firstIssue
    ? describeIssue(firstIssue)
    : nextSection ? `Fill in ${SECTION_LABELS[nextSection]}` : null
  const totals = [
    errors.length > 0 ? count(errors.length, 'error') : '',
    warnings.length > 0 ? count(warnings.length, 'warning') : '',
  ].filter(Boolean).join(', ')

  if (!next) {
    return (
      <div className="completion-strip">
        <p className="completion-done"><IconCheck size={13} /> Nothing left to fix. Read the PDF once before you send it.</p>
      </div>
    )
  }

  return (
    <div className="completion-strip">
      <div className="completion-head">
        <span className="completion-title">Resume Readiness</span>
        <span className="completion-value" title={`${readiness.done} of ${readiness.total} sections filled in`}>
          {readiness.percent}%
        </span>
      </div>
      <div className="completion-track" aria-hidden>
        <span className="completion-fill" style={{ width: `${readiness.percent}%` }} />
      </div>
      <div className="completion-next">
        <button
          type="button"
          className={`fix-next ${errors.length > 0 ? 'error' : 'warn'}`}
          title="Ctrl/Cmd+Shift+J"
          onClick={onFixNext}
        >
          <IconAlertTriangle size={13} />
          <span>Fix next: {next}</span>
        </button>
        {totals ? <span className="completion-totals">{totals}</span> : null}
      </div>
      {isEmpty ? <p className="completion-empty-note">Add your name and contact details to begin.</p> : null}
    </div>
  )
}
