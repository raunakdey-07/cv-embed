/**
 * Validation messages name a place in the data, such as
 * `experience[0].bullets[1]`, because hosts read them through the SDK. People
 * filling in the form need the words they see on screen, and the exact field.
 */
const ENTRY: Record<string, { label: string; field: string }> = {
  education: { label: 'Education', field: 'education' },
  experience: { label: 'Experience', field: 'experience' },
  projects: { label: 'Project', field: 'project' },
  certifications: { label: 'Certification', field: 'certification' },
  accomplishments: { label: 'Accomplishment', field: 'accomplishment' },
  activities: { label: 'Activity', field: 'activity' },
  volunteering: { label: 'Volunteering', field: 'volunteering' },
  publications: { label: 'Publication', field: 'publication' },
}

/** Data key to [word on screen, last part of the input's name]. */
const KEY: Record<string, [string, string]> = {
  institution: ['institution', 'institution'],
  degree: ['degree', 'degree'],
  startDate: ['start', 'start'],
  endDate: ['end', 'end'],
  date: ['date', 'date'],
  projectLink: ['project link', 'link'],
  repoLink: ['repo link', 'repo'],
  credentialUrl: ['credential URL', 'url'],
  referenceUrl: ['reference URL', 'url'],
  url: ['URL', 'url'],
}

const PATH = /^(basics\.links|\w+)\[(\d+)\](?:\.(\w+)(?:\[(\d+)\])?)?/

export function describeIssue(issue: string): string {
  if (issue === 'basics requires an email address or phone number') return 'Add an email address or phone number'
  const basics = issue.match(/^basics\.(\w+) (.*)$/)
  if (basics) return `${basics[1][0].toUpperCase()}${basics[1].slice(1)} ${basics[2]}`

  const match = issue.match(PATH)
  if (!match) return issue
  const [path, section, index, key, bullet] = match
  const rest = issue.slice(path.length)
  const entry = section === 'basics.links' ? 'Link' : ENTRY[section]?.label
  if (!entry) return issue
  const place = bullet !== undefined ? `, bullet ${Number(bullet) + 1}` : key ? ` ${KEY[key]?.[0] ?? key}` : ''
  return `${entry} ${Number(index) + 1}${place}${rest}`
}

/** The `name` of the input that fixes this issue, when one field does. */
export function fieldForIssue(issue: string): string | null {
  const basics = issue.match(/^basics\.(\w+) /)
  if (basics) return basics[1]
  if (issue.startsWith('basics requires')) return 'email'
  const match = issue.match(PATH)
  if (!match) return null
  const [, section, index, key, bullet] = match
  const prefix = section === 'basics.links' ? 'link' : ENTRY[section]?.field
  if (!prefix || !key) return null
  return bullet !== undefined ? `${prefix}-${index}-bullet-${bullet}` : `${prefix}-${index}-${KEY[key]?.[1] ?? key}`
}
