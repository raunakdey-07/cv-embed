import { describeDateProblem, describeRangeProblem } from '../lib/dates'
import { clampScore } from '../lib/scoring'
import { getSafeExternalUrl } from '../lib/url'
import { createDefaultDocumentOptions, type Resume, type ResumeSectionKey, type ValidationIssue, type ValidationResult } from '../types/resume'
import { resumeSchema } from './resumeSchema'

const MAX_EXPERIENCE_BULLETS = 4
const MAX_PROJECT_BULLETS = 3
const MAX_ACCOMPLISHMENT_BULLETS = 3
const MAX_VOLUNTEERING_BULLETS = 4
const MAX_BULLET_CHARS = 180

const SECTIONS = createDefaultDocumentOptions().showSections

const ERROR_PENALTY = 15
const WARNING_PENALTY = 3

// A single rule can fire many times on one CV: a dense CV trips the per-entry
// bullet caps dozens of times. Charging per instance turned length into
// punishment, so a longer, more credible CV scored worse than a shorter one and
// the quality score bottomed out at zero. Penalties are counted per rule and
// capped, so each distinct problem costs a bounded amount and adding a fifth
// role no longer keeps subtracting.
const MAX_INSTANCES_PER_RULE = 2

function warningRuleKey(warning: string): string {
  return warning.replace(/\[\d+\]/g, '[]').replace(/\d+/g, 'N')
}

function warningPenalty(warnings: string[]): number {
  const perRule = new Map<string, number>()
  for (const warning of warnings) {
    const rule = warningRuleKey(warning)
    perRule.set(rule, (perRule.get(rule) ?? 0) + 1)
  }
  let penalty = 0
  for (const count of perRule.values()) {
    penalty += Math.min(count, MAX_INSTANCES_PER_RULE) * WARNING_PENALTY
  }
  return penalty
}

function isBlank(value: string): boolean {
  return value.trim().length === 0
}


function hasAnyText(values: string[]): boolean {
  return values.some((value) => !isBlank(value))
}

function isVisible(resume: Resume, section: ResumeSectionKey): boolean {
  return resume.meta.documentOptions.showSections[section]
}

function dedupeAndFindDuplicates(skills: string[]): string[] {
  const seen = new Set<string>()
  const duplicates = new Set<string>()

  for (const skill of skills) {
    const normalized = skill.trim().toLowerCase()
    if (!normalized) continue
    if (seen.has(normalized)) duplicates.add(skill.trim())
    else seen.add(normalized)
  }

  return [...duplicates]
}

type Warn = (section: ValidationIssue['section'], code: string, message: string) => void

function validateUrlField(value: string, section: ValidationIssue['section'], path: string, warn: Warn): void {
  if (value && !getSafeExternalUrl(value)) {
    warn(section, 'invalid-url', `${path} must be a complete http:// or https:// URL`)
  }
}

function validateDates(section: ResumeSectionKey, items: Array<{ startDate: string; endDate: string }>, warn: Warn): void {
  items.forEach((item, index) => {
    const problem = describeRangeProblem(item.startDate, item.endDate)
    if (problem.start) warn(section, 'invalid-date', `${section}[${index}].startDate: ${problem.start}`)
    if (problem.end) warn(section, 'invalid-date', `${section}[${index}].endDate: ${problem.end}`)
  })
}

function calculateCompletenessScore(resume: Resume): number {
  const hasText = (value: string) => !isBlank(value)
  const uniqueSkills = [...new Set([
    ...resume.skills.languages,
    ...resume.skills.frameworks,
    ...resume.skills.tools,
    ...resume.skills.other,
  ].map((skill) => skill.trim().toLowerCase()).filter(Boolean))]
  const hasEducation = resume.education.some((item) => hasAnyText([
    item.institution,
    item.degree,
    item.field,
    item.cgpa,
    item.startDate,
    item.endDate,
    item.location,
  ]))
  const hasExperience = resume.experience.some((item) => hasAnyText([
    item.company,
    item.role,
    item.location,
    item.startDate,
    item.endDate,
    ...item.bullets,
  ]))
  const hasProjects = resume.projects.some((item) => hasAnyText([
    item.title,
    item.projectLink,
    item.repoLink,
    ...item.techStack,
    item.startDate,
    item.endDate,
    ...item.bullets,
  ]))

  const checks = [
    hasText(resume.basics.name),
    hasText(resume.basics.email) || hasText(resume.basics.phone),
    !isVisible(resume, 'summary') || hasText(resume.basics.summary),
    !isVisible(resume, 'education') || hasEducation,
    !isVisible(resume, 'experience') && !isVisible(resume, 'projects') || hasExperience || hasProjects,
    !isVisible(resume, 'skills') || uniqueSkills.length >= 3,
    resume.basics.links.some((link) => Boolean(getSafeExternalUrl(link.url))),
  ]

  return clampScore(Math.round((checks.filter(Boolean).length / checks.length) * 100))
}

function toResult(issues: ValidationIssue[], qualityScore: number, completenessScore: number): ValidationResult {
  const messages = (severity: ValidationIssue['severity']) => issues.filter((issue) => issue.severity === severity).map((issue) => issue.message)
  const errors = messages('error')
  return {
    valid: errors.length === 0,
    issues,
    errors,
    warnings: messages('warning'),
    qualityScore,
    completenessScore,
    score: clampScore(Math.round((qualityScore + completenessScore) / 2)),
  }
}

export function validateResume(resume: Resume): ValidationResult {
  const errors: ValidationIssue[] = []
  const warnings: ValidationIssue[] = []
  const fail: Warn = (section, code, message) => errors.push({ severity: 'error', section, code, message })
  const warn: Warn = (section, code, message) => warnings.push({ severity: 'warning', section, code, message })

  const schemaResult = resumeSchema.safeParse(resume)
  if (!schemaResult.success) {
    for (const issue of schemaResult.error.issues) {
      const [root] = issue.path
      const section = typeof root === 'string' && root in SECTIONS ? root as ResumeSectionKey : 'basics'
      fail(section, 'schema', `${issue.path.join('.')}: ${issue.message}`)
    }
    return toResult(errors, 0, 0)
  }

  if (isBlank(resume.basics.name)) {
    fail('basics', 'required', 'basics.name is required')
  }
  if (isBlank(resume.basics.email) && isBlank(resume.basics.phone)) {
    fail('basics', 'required', 'basics requires an email address or phone number')
  }
  if (!isBlank(resume.basics.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resume.basics.email.trim())) {
    warn('basics', 'invalid-email', 'basics.email should use a valid email address')
  }

  if (isVisible(resume, 'summary') && isBlank(resume.basics.summary)) {
    warn('summary', 'empty', 'Adding a concise summary may improve profile strength')
  }

  if (isVisible(resume, 'education')) {
    const meaningfulEducation = resume.education.some((item) => hasAnyText([
      item.institution,
      item.degree,
      item.field,
      item.cgpa,
      item.startDate,
      item.endDate,
      item.location,
    ]))
    if (!meaningfulEducation) {
      warn('education', 'minimum', 'Add at least one education entry or hide the Education section')
    }
    resume.education.forEach((item, index) => {
      if (isBlank(item.institution)) warn('education', 'empty', `education[${index}].institution will appear empty`)
      if (isBlank(item.degree)) warn('education', 'empty', `education[${index}].degree will appear empty`)
    })
  }

  if (isVisible(resume, 'experience')) {
    resume.experience.forEach((item, index) => {
      if (item.bullets.length > MAX_EXPERIENCE_BULLETS) {
        warn('experience', 'max-items', `experience[${index}] has more than ${MAX_EXPERIENCE_BULLETS} bullets`)
      }
      item.bullets.forEach((bullet, bulletIndex) => {
        if (bullet.length > MAX_BULLET_CHARS) {
          warn('experience', 'max-length', `experience[${index}].bullets[${bulletIndex}] is longer than ${MAX_BULLET_CHARS} characters`)
        }
      })
    })
  }

  if (isVisible(resume, 'projects')) {
    resume.projects.forEach((item, index) => {
      if (item.bullets.length > MAX_PROJECT_BULLETS) {
        warn('projects', 'max-items', `projects[${index}] has more than ${MAX_PROJECT_BULLETS} bullets`)
      }
      item.bullets.forEach((bullet, bulletIndex) => {
        if (bullet.length > MAX_BULLET_CHARS) {
          warn('projects', 'max-length', `projects[${index}].bullets[${bulletIndex}] is longer than ${MAX_BULLET_CHARS} characters`)
        }
      })
      validateUrlField(item.projectLink, 'projects', `projects[${index}].projectLink`, warn)
      validateUrlField(item.repoLink, 'projects', `projects[${index}].repoLink`, warn)
    })
  }

  if (isVisible(resume, 'experience') || isVisible(resume, 'projects')) {
    const hasExperience = resume.experience.some((item) => hasAnyText([
      item.company,
      item.role,
      item.location,
      item.startDate,
      item.endDate,
      ...item.bullets,
    ]))
    const hasProjects = resume.projects.some((item) => hasAnyText([
      item.title,
      item.projectLink,
      item.repoLink,
      ...item.techStack,
      item.startDate,
      item.endDate,
      ...item.bullets,
    ]))
    if (!hasExperience && !hasProjects) {
      warn(isVisible(resume, 'experience') ? 'experience' : 'projects', 'minimum', 'Add at least one experience or project entry, or hide those sections')
    }
  }

  const allSkills = [
    ...resume.skills.languages,
    ...resume.skills.frameworks,
    ...resume.skills.tools,
    ...resume.skills.other,
  ]
  const uniqueSkills = [...new Set(allSkills.map((skill) => skill.trim().toLowerCase()).filter(Boolean))]
  const duplicateSkills = dedupeAndFindDuplicates(allSkills)
  if (duplicateSkills.length > 0) {
    warn('skills', 'duplicate', `Duplicate skills detected: ${duplicateSkills.join(', ')}`)
  }
  if (isVisible(resume, 'skills') && uniqueSkills.length < 3) {
    warn('skills', 'minimum', 'Add at least 3 distinct skills for a more complete Skills section')
  }

  if (isVisible(resume, 'certifications')) {
    resume.certifications.forEach((item, index) => {
      validateUrlField(item.credentialUrl, 'certifications', `certifications[${index}].credentialUrl`, warn)
    })
  }
  if (isVisible(resume, 'accomplishments')) {
    resume.accomplishments.forEach((item, index) => {
      if (item.bullets.length > MAX_ACCOMPLISHMENT_BULLETS) {
        warn('accomplishments', 'max-items', `accomplishments[${index}] has more than ${MAX_ACCOMPLISHMENT_BULLETS} bullets`)
      }
      item.bullets.forEach((bullet, bulletIndex) => {
        if (bullet.length > MAX_BULLET_CHARS) {
          warn('accomplishments', 'max-length', `accomplishments[${index}].bullets[${bulletIndex}] is longer than ${MAX_BULLET_CHARS} characters`)
        }
      })
    })
  }
  if (isVisible(resume, 'activities')) {
    resume.activities.forEach((item, index) => {
      validateUrlField(item.referenceUrl, 'activities', `activities[${index}].referenceUrl`, warn)
    })
  }
  if (isVisible(resume, 'volunteering')) {
    resume.volunteering.forEach((item, index) => {
      if (item.bullets.length > MAX_VOLUNTEERING_BULLETS) {
        warn('volunteering', 'max-items', `volunteering[${index}] has more than ${MAX_VOLUNTEERING_BULLETS} bullets`)
      }
      item.bullets.forEach((bullet, bulletIndex) => {
        if (bullet.length > MAX_BULLET_CHARS) {
          warn('volunteering', 'max-length', `volunteering[${index}].bullets[${bulletIndex}] is longer than ${MAX_BULLET_CHARS} characters`)
        }
      })
    })
  }
  if (isVisible(resume, 'publications')) {
    resume.publications.forEach((item, index) => {
      validateUrlField(item.url, 'publications', `publications[${index}].url`, warn)
    })
  }

  for (const section of ['education', 'experience', 'projects', 'accomplishments', 'activities', 'volunteering'] as const) {
    if (isVisible(resume, section)) validateDates(section, resume[section], warn)
  }
  for (const section of ['certifications', 'publications'] as const) {
    if (!isVisible(resume, section)) continue
    resume[section].forEach((item, index) => {
      const problem = describeDateProblem(item.date)
      if (problem) warn(section, 'invalid-date', `${section}[${index}].date: ${problem}`)
    })
  }

  resume.basics.links.forEach((link, index) => {
    validateUrlField(link.url, 'basics', `basics.links[${index}].url`, warn)
  })

  const roughLength = JSON.stringify(resume).length
  if (roughLength > 6000) {
    warn('basics', 'length', 'Resume may be longer than one page. Check the PDF page estimate before export.')
  }

  // The rubric applies error/warning penalties to a content-bearing CV. The
  // completeness score is also the content coverage gate, so default sections
  // and formatting alone cannot produce a non-zero quality score.
  const completenessScore = calculateCompletenessScore(resume)
  const penaltyAdjustedQuality = clampScore(100 - errors.length * ERROR_PENALTY - warningPenalty(warnings.map((issue) => issue.message)))
  const qualityScore = completenessScore === 0
    ? 0
    : clampScore(Math.round(penaltyAdjustedQuality * completenessScore / 100))

  return toResult([...errors, ...warnings], qualityScore, completenessScore)
}
