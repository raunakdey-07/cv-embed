import { describe, expect, it } from 'vitest'
import { normalizeResume } from './utils'
import { measureReadiness } from './readiness'

const showSections = { summary: true, education: true, experience: true, projects: true, skills: true }

describe('measureReadiness', () => {
  it('asks for the basics first on an empty CV', () => {
    const readiness = measureReadiness(normalizeResume({ meta: { documentOptions: { showSections } } }))
    expect(readiness).toMatchObject({ done: 0, total: 6, percent: 0, firstMissingEssentialSection: 'basics' })
  })

  it('accepts projects in place of experience, but wants three skills', () => {
    const readiness = measureReadiness(normalizeResume({
      meta: { documentOptions: { showSections } },
      basics: { name: 'Ada', phone: '1' },
      education: [{ institution: 'Home' }],
      projects: [{ title: 'Notes' }],
      skills: { languages: ['Maths', 'maths', 'French'] },
    }))
    expect(readiness).toMatchObject({ essentialsDone: 3, essentialsTotal: 4, firstMissingEssentialSection: 'skills' })
  })

  it('does not count sections that are hidden', () => {
    const readiness = measureReadiness(normalizeResume({
      meta: { documentOptions: { showSections: { summary: true } } },
      basics: { name: 'Ada', email: 'ada@example.com', summary: 'Writes programs.' },
    }))
    expect(readiness).toMatchObject({ percent: 100, firstMissingEssentialSection: null })
  })
})
