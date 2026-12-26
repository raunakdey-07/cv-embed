import { TemplateRenderer } from '../../components/templates/TemplateRenderer'
import { IconEye } from '../../components/ui/Icons'
import { isBlankResume } from '../../lib/contentChecks'
import type { Resume } from '../../types/resume'
import type { usePageCount } from './usePageCount'

interface PreviewPaneProps {
  resume: Resume
  /** Fades in when it replaces the form, on narrow screens. */
  animate: boolean
  pageCount: ReturnType<typeof usePageCount>
}

/** The finished CV. It stays beside the form while the form scrolls. */
export function PreviewPane({ resume, animate, pageCount: { indicator, isEstimating } }: PreviewPaneProps) {
  return (
    <section className={`right-pane panel ${animate ? 'mobile-pane-enter' : ''}`} aria-label="Preview">
      <div className="preview-head">
        <IconEye size={16} />
        <h2 className="section-title">Preview</h2>
        {indicator ? (
          <span className={`page-indicator${isEstimating ? ' estimating' : ''}`} title={indicator.title}>{indicator.text}</span>
        ) : null}
      </div>
      <div className="resume-preview-canvas">
        <TemplateRenderer resume={resume} />
        {isBlankResume(resume) ? <p className="preview-empty">Your CV appears here as you type.</p> : null}
      </div>
    </section>
  )
}
