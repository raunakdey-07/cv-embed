import type { BuilderSectionId } from '../../lib/nextAction'

export type SectionId =
  | 'basics' | 'summary' | 'education' | 'experience' | 'projects'
  | 'skills' | 'certifications' | 'accomplishments' | 'activities' | 'volunteering' | 'publications'
  | 'document-options'

/** Tab names. Some are shorter than the section's own title. */
export const SECTION_NAV: { id: SectionId; label: string }[] = [
  { id: 'basics', label: 'Basics' },
  { id: 'document-options', label: 'Format' },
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
  'document-options': 'Format',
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

/** Validation messages name a path or a section; this finds the panel to open. */
export function getSectionFromIssue(issue: string): BuilderSectionId {
  const value = issue.toLowerCase()
  if (value.includes('basics')) return 'basics'
  if (value.includes('summary')) return 'summary'
  if (value.includes('education')) return 'education'
  if (value.includes('experience')) return 'experience'
  if (value.includes('projects') || value.includes('project')) return 'projects'
  if (value.includes('skills') || value.includes('skill')) return 'skills'
  if (value.includes('certifications') || value.includes('certification')) return 'certifications'
  if (value.includes('accomplishments') || value.includes('accomplishment')) return 'accomplishments'
  if (value.includes('activities') || value.includes('activity')) return 'activities'
  if (value.includes('volunteering') || value.includes('volunteer')) return 'volunteering'
  if (value.includes('publications') || value.includes('publication')) return 'publications'
  return 'basics'
}
