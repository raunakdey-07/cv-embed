import type { BuilderSectionId } from './nextAction'
import type { Resume } from '../types/resume'

export type Readiness = ReturnType<typeof measureReadiness>

/** How much of the CV is filled in, and the first essential part that is not. */
export function measureReadiness(resume: Resume) {
  const hasText = (value: string) => value.trim().length > 0
  const uniqueSkillCount = new Set([
    ...resume.skills.languages,
    ...resume.skills.frameworks,
    ...resume.skills.tools,
    ...resume.skills.other,
  ].map((value) => value.trim().toLowerCase()).filter(Boolean)).size
  const visibleSections = resume.meta.documentOptions.showSections

  const sectionCompletion = {
    summary: hasText(resume.basics.summary),
    education: resume.education.some((item) => [item.institution, item.degree, item.field, item.cgpa, item.startDate, item.endDate, item.location].some(hasText)),
    experience: resume.experience.some((item) => [item.company, item.role, item.location, item.startDate, item.endDate].some(hasText) || item.bullets.some(hasText)),
    projects: resume.projects.some((item) => [item.title, item.projectLink, item.repoLink, item.startDate, item.endDate].some(hasText) || item.techStack.some(hasText) || item.bullets.some(hasText)),
    skills: [
      ...resume.skills.languages,
      ...resume.skills.frameworks,
      ...resume.skills.tools,
      ...resume.skills.other,
    ].some(hasText),
    certifications: resume.certifications.some((item) => [item.title, item.issuer, item.date, item.credentialId, item.credentialUrl].some(hasText)),
    accomplishments: resume.accomplishments.some((item) => [item.title, item.organization, item.location].some(hasText) || item.bullets.some(hasText)),
    activities: resume.activities.some((item) => [item.role, item.organization, item.location, item.referenceUrl].some(hasText)),
    volunteering: resume.volunteering.some((item) => [item.role, item.organization, item.location].some(hasText) || item.bullets.some(hasText)),
    publications: resume.publications.some((item) => [item.title, item.venue, item.date, item.url].some(hasText)),
  }

  const basicsCoreReady = hasText(resume.basics.name) && (hasText(resume.basics.email) || hasText(resume.basics.phone))
  const essentialChecks: Array<{ section: BuilderSectionId; ready: boolean }> = [
    { section: 'basics', ready: basicsCoreReady },
  ]
  if (visibleSections.education) {
    essentialChecks.push({ section: 'education', ready: sectionCompletion.education })
  }
  if (visibleSections.experience || visibleSections.projects) {
    essentialChecks.push({
      section: visibleSections.experience ? 'experience' : 'projects',
      ready: sectionCompletion.experience || sectionCompletion.projects,
    })
  }
  if (visibleSections.skills) {
    essentialChecks.push({ section: 'skills', ready: uniqueSkillCount >= 3 })
  }

  const firstMissingEssentialSection = essentialChecks.find((check) => !check.ready)?.section ?? null
  const visibleSectionKeys = Object.entries(visibleSections)
    .filter(([, visible]) => visible)
    .map(([section]) => section as keyof typeof sectionCompletion)
  const blocksTotal = 1 + visibleSectionKeys.length
  const blocksDone = (basicsCoreReady ? 1 : 0) + visibleSectionKeys.filter((section) => sectionCompletion[section]).length
  const essentialsDone = essentialChecks.filter((check) => check.ready).length
  const essentialsTotal = essentialChecks.length

  return {
    done: blocksDone,
    total: blocksTotal,
    percent: blocksTotal > 0 ? Math.round((blocksDone / blocksTotal) * 100) : 0,
    essentialsDone,
    essentialsTotal,
    essentialsPercent: Math.round((essentialsDone / essentialsTotal) * 100),
    firstMissingEssentialSection,
  }
}
