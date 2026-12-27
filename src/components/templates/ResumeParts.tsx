import {
  hasAccomplishmentItem,
  hasActivityItem,
  hasCertificationItem,
  hasEducationItem,
  hasExperienceItem,
  hasProjectItem,
  hasPublicationItem,
  hasVolunteeringItem,
  isSectionVisible,
  sectionHasContent,
} from '../../lib/contentChecks'
import { formatCertification, formatEducationDetail, formatEntryTitle, SECTION_HEADINGS } from '../../lib/exportText'
import { getSafeExternalUrl } from '../../lib/url'
import { formatDateRangeByStyle, formatSingleDate } from '../../lib/utils'
import type { Resume, ResumeSectionKey } from '../../types/resume'

interface SectionProps {
  resume: Resume
  sectionId: ResumeSectionKey
}

/** Name, headline, contact line and links. Shared by every template. */
export function ResumeIdentity({ resume }: { resume: Resume }) {
  const { linkDisplay } = resume.meta.documentOptions
  const linkText = (label: string, url: string) => (linkDisplay === 'url' ? url : label || url)

  return (
    <>
      {resume.basics.name ? <h1>{resume.basics.name}</h1> : null}
      {resume.basics.headline ? <p>{resume.basics.headline}</p> : null}
      <p>
        {[resume.basics.email, resume.basics.phone, resume.basics.location].filter(Boolean).join(' • ')}
      </p>
      <div className="link-row">
        {resume.basics.links.map((link, index) => {
          const safeUrl = getSafeExternalUrl(link.url)
          return safeUrl ? (
            <a href={safeUrl} target="_blank" rel="noreferrer" key={`${link.url}-${index}`}>
              {linkText(link.label, link.url)}
            </a>
          ) : null
        })}
      </div>
    </>
  )
}

/** One section of a CV as HTML, or nothing when it is hidden or empty. */
export function ResumeSection({ resume, sectionId }: SectionProps) {
  const options = resume.meta.documentOptions
  const bulletPrefix = options.bulletStyle === 'dash' ? '—' : '•'
  const singleDate = (value: string) => formatSingleDate(value, options.dateStyle)

  if (!isSectionVisible(resume, sectionId) || !sectionHasContent(resume, sectionId)) return null

  switch (sectionId) {
    case 'summary':
      return (
        <section data-section={sectionId}>
          <h2>{SECTION_HEADINGS[sectionId]}</h2>
          <p>{resume.basics.summary}</p>
        </section>
      )
    case 'education':
      return (
        <section data-section={sectionId}>
          <h2>{SECTION_HEADINGS[sectionId]}</h2>
          {resume.education.filter(hasEducationItem).map((item, index) => (
            <div key={index} className="resume-item">
              <div className="resume-row">
                <strong>{item.institution}</strong>
                <div className="resume-row-meta">{formatDateRangeByStyle(item.startDate, item.endDate, options.dateStyle)}</div>
              </div>
              <p>{formatEducationDetail(item)}</p>
              {item.location ? <p>{item.location}</p> : null}
            </div>
          ))}
        </section>
      )
    case 'experience':
      return (
        <section data-section={sectionId}>
          <h2>{SECTION_HEADINGS[sectionId]}</h2>
          {resume.experience.filter(hasExperienceItem).map((item, index) => (
            <div key={index} className="resume-item">
              <div className="resume-row">
                <strong>
                  {formatEntryTitle(item.role, item.company)}
                </strong>
                <div className="resume-row-meta">{formatDateRangeByStyle(item.startDate, item.endDate, options.dateStyle)}</div>
              </div>
              {item.location ? <p>{item.location}</p> : null}
              <ul>
                {item.bullets.filter(Boolean).map((bullet, bulletIndex) => (
                  <li key={bulletIndex}>{bulletPrefix} {bullet}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )
    case 'projects':
      return (
        <section data-section={sectionId}>
          <h2>{SECTION_HEADINGS[sectionId]}</h2>
          {resume.projects.filter(hasProjectItem).map((item, index) => (
            <div key={index} className="resume-item">
              <div className="resume-row">
                <strong>{item.title}</strong>
                <div className="resume-row-meta">{formatDateRangeByStyle(item.startDate, item.endDate, options.dateStyle)}</div>
              </div>
              {item.techStack.length > 0 ? <p>Tech: {item.techStack.join(', ')}</p> : null}
              {item.projectLink ? <p>Live: {getSafeExternalUrl(item.projectLink) ? <a href={getSafeExternalUrl(item.projectLink)} target="_blank" rel="noreferrer">{item.projectLink}</a> : item.projectLink}</p> : null}
              {item.repoLink ? <p>Repo: {getSafeExternalUrl(item.repoLink) ? <a href={getSafeExternalUrl(item.repoLink)} target="_blank" rel="noreferrer">{item.repoLink}</a> : item.repoLink}</p> : null}
              <ul>
                {item.bullets.filter(Boolean).map((bullet, bulletIndex) => (
                  <li key={bulletIndex}>{bulletPrefix} {bullet}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )
    case 'skills':
      return (
        <section data-section={sectionId}>
          <h2>{SECTION_HEADINGS[sectionId]}</h2>
          <div className="resume-skill-grid">
            {resume.skills.languages.length > 0 ? <p><strong>Languages:</strong> {resume.skills.languages.join(', ')}</p> : null}
            {resume.skills.frameworks.length > 0 ? <p><strong>Frameworks:</strong> {resume.skills.frameworks.join(', ')}</p> : null}
            {resume.skills.tools.length > 0 ? <p><strong>Tools:</strong> {resume.skills.tools.join(', ')}</p> : null}
            {resume.skills.other.length > 0 ? <p><strong>Other:</strong> {resume.skills.other.join(', ')}</p> : null}
          </div>
        </section>
      )
    case 'certifications':
      return (
        <section data-section={sectionId}>
          <h2>{SECTION_HEADINGS[sectionId]}</h2>
          <ul>
            {resume.certifications.filter(hasCertificationItem).map((item, index) => (
              <li key={index}>
                {bulletPrefix} {formatCertification(item, singleDate(item.date))}
              </li>
            ))}
          </ul>
        </section>
      )
    case 'accomplishments':
      return (
        <section data-section={sectionId}>
          <h2>{SECTION_HEADINGS[sectionId]}</h2>
          {resume.accomplishments.filter(hasAccomplishmentItem).map((item, index) => (
            <div key={index} className="resume-item">
              <div className="resume-row">
                <strong>{item.title}</strong>
                <div className="resume-row-meta">{formatDateRangeByStyle(item.startDate, item.endDate, options.dateStyle)}</div>
              </div>
              <p>{[item.organization, item.location].filter(Boolean).join(' • ')}</p>
              <ul>
                {item.bullets.filter(Boolean).map((bullet, bulletIndex) => (
                  <li key={bulletIndex}>{bulletPrefix} {bullet}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )
    case 'activities':
      return (
        <section data-section={sectionId}>
          <h2>{SECTION_HEADINGS[sectionId]}</h2>
          {resume.activities.filter(hasActivityItem).map((item, index) => (
            <div key={index} className="resume-item">
              <div className="resume-row">
                <strong>{formatEntryTitle(item.role, item.organization)}</strong>
                <div className="resume-row-meta">{formatDateRangeByStyle(item.startDate, item.endDate, options.dateStyle)}</div>
              </div>
              {item.location ? <p>{item.location}</p> : null}
              {item.referenceUrl ? (
                getSafeExternalUrl(item.referenceUrl)
                  ? <a href={getSafeExternalUrl(item.referenceUrl)} target="_blank" rel="noreferrer">Reference / Certificate</a>
                  : <span>Reference / Certificate: {item.referenceUrl}</span>
              ) : null}
            </div>
          ))}
        </section>
      )
    case 'volunteering':
      return (
        <section data-section={sectionId}>
          <h2>{SECTION_HEADINGS[sectionId]}</h2>
          {resume.volunteering.filter(hasVolunteeringItem).map((item, index) => (
            <div key={index} className="resume-item">
              <div className="resume-row">
                <strong>{formatEntryTitle(item.role, item.organization)}</strong>
                <div className="resume-row-meta">{formatDateRangeByStyle(item.startDate, item.endDate, options.dateStyle)}</div>
              </div>
              {item.location ? <p>{item.location}</p> : null}
              <ul>
                {item.bullets.filter(Boolean).map((bullet, bulletIndex) => (
                  <li key={bulletIndex}>{bulletPrefix} {bullet}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )
    case 'publications':
      return (
        <section data-section={sectionId}>
          <h2>{SECTION_HEADINGS[sectionId]}</h2>
          {resume.publications.filter(hasPublicationItem).map((item, index) => (
            <div key={index} className="resume-item">
              <div className="resume-row">
                <strong>{item.title}</strong>
                <div className="resume-row-meta">{singleDate(item.date)}</div>
              </div>
              <p>{item.venue}</p>
              {item.url ? (
                getSafeExternalUrl(item.url)
                  ? <a href={getSafeExternalUrl(item.url)} target="_blank" rel="noreferrer">{item.url}</a>
                  : <span>{item.url}</span>
              ) : null}
            </div>
          ))}
        </section>
      )
    default:
      return null
  }
}
