import type { Resume, ResumeSectionKey } from '../types/resume'

/** The headings on the CV: on screen, in the PDF and in the Word file. */
export const SECTION_HEADINGS: Record<ResumeSectionKey, string> = {
  summary: 'Summary',
  education: 'Education',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  certifications: 'Certifications',
  accomplishments: 'Accomplishments',
  activities: 'Extra-curricular Activities',
  volunteering: 'Volunteering',
  publications: 'Publications',
}

// Characters XML 1.0 cannot carry at all, even escaped. Text pasted from Word
// or a PDF often brings a vertical tab or form feed along, invisible in the
// editor, and one of them is enough for Word to refuse the whole file.
// eslint-disable-next-line no-control-regex
const ILLEGAL_IN_XML = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g

export function cleanExportText(value: string): string {
  return value.replace(ILLEGAL_IN_XML, ' ')
}

function cleanDeep<T>(value: T): T {
  if (typeof value === 'string') return cleanExportText(value) as T
  if (Array.isArray(value)) return value.map(cleanDeep) as T
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, cleanDeep(entry)])) as T
  }
  return value
}

/** A copy of the CV whose text is safe to write into a PDF or DOCX file. */
export function prepareForExport(resume: Resume): Resume {
  return cleanDeep(resume)
}

/** "Role, Company", or whichever half was filled in. */
export function formatEntryTitle(title: string, organization: string): string {
  return [title, organization].filter(Boolean).join(', ')
}

export function formatEducationDetail(item: Resume['education'][number]): string {
  return [item.degree, item.field, item.cgpa ? `CGPA ${item.cgpa}` : ''].filter(Boolean).join(' • ')
}

/** One line per certification, joining only the parts that were filled in. */
export function formatCertification(item: Resume['certifications'][number], date: string): string {
  const name = [item.title, item.issuer].filter(Boolean).join(' - ')
  const credential = item.credentialId ? `ID: ${item.credentialId}` : ''
  return [`${name}${date ? ` (${date})` : ''}`.trim(), credential, item.credentialUrl].filter(Boolean).join(' • ')
}

/** What a file manager, a reader's title bar or an ATS shows for the file. */
export function documentTitle(resume: Resume): string {
  const name = resume.basics.name.trim()
  return name ? `${name} - CV` : 'CV'
}
