import { getOrderedSectionIds } from '../../lib/contentChecks'
import type { ResumeSectionKey } from '../../types/resume'
import { ResumeIdentity, ResumeSection } from './ResumeParts'
import { paperProps, type TemplateProps } from './templateProps'

const WIDE_COLUMN: ResumeSectionKey[] = ['summary', 'experience', 'projects']

/** Two columns: what someone has done on the left, everything else on the right. */
export function CompactTemplate(props: TemplateProps) {
  const { resume } = props
  const order = getOrderedSectionIds(resume)
  const columns = [
    order.filter((sectionId) => WIDE_COLUMN.includes(sectionId)),
    order.filter((sectionId) => !WIDE_COLUMN.includes(sectionId)),
  ]

  return (
    <article {...paperProps(props, 'template-compact')}>
      <header className="resume-header resume-compact-header">
        <div className="resume-compact-header-main">
          <ResumeIdentity resume={resume} />
        </div>
      </header>
      <div className="resume-compact-grid">
        {columns.map((sectionIds, column) => (
          <div key={column} className="resume-compact-column">
            {sectionIds.map((sectionId) => (
              <ResumeSection key={sectionId} resume={resume} sectionId={sectionId} />
            ))}
          </div>
        ))}
      </div>
    </article>
  )
}
