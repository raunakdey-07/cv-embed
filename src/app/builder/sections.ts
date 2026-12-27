import type { ResumeSectionKey } from '../../types/resume'

export type SectionId = 'basics' | ResumeSectionKey

/** Tab names. Some are shorter than the section's own title. */
export const SECTION_NAV: { id: SectionId; label: string }[] = [
  { id: 'basics', label: 'Basics' },
  { id: 'summary', label: 'Summary' },
  { id: 'education', label: 'Education' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'certifications', label: 'Certifications' },
  { id: 'accomplishments', label: 'Awards' },
  { id: 'activities', label: 'Activities' },
  { id: 'volunteering', label: 'Volunteer' },
  { id: 'publications', label: 'Publications' },
]

export const SECTION_LABELS: Record<SectionId, string> = {
  basics: 'Basics',
  summary: 'Summary',
  education: 'Education',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  certifications: 'Certifications',
  accomplishments: 'Accomplishments',
  activities: 'Activities',
  volunteering: 'Volunteering',
  publications: 'Publications',
}
