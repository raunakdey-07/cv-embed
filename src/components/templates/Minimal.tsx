import { getOrderedSectionIds } from '../../lib/contentChecks'
import { ResumeIdentity, ResumeSection } from './ResumeParts'
import { paperProps, type TemplateProps } from './templateProps'

/** One column, in the order the person chose. The same order as PDF and Word. */
export function MinimalTemplate(props: TemplateProps) {
  const { resume } = props
  return (
    <article {...paperProps(props)}>
      <header className="resume-header">
        <ResumeIdentity resume={resume} />
      </header>
      {getOrderedSectionIds(resume).map((sectionId) => (
        <ResumeSection key={sectionId} resume={resume} sectionId={sectionId} />
      ))}
    </article>
  )
}
