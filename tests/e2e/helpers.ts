import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { encodeResumeForUrl, normalizeResume } from '../../src/lib/utils'
import type { DocumentOptions, Resume } from '../../src/types/resume'

/** A one-page CV with something in every section that is on by default. */
export function sampleResume(options: Partial<DocumentOptions> = {}, template: Resume['meta']['template'] = 'minimal'): Resume {
  const resume = normalizeResume({
    basics: {
      name: 'Aarav Sharma',
      headline: 'Data Scientist',
      email: 'aarav@example.com',
      phone: '+91 98765 43210',
      location: 'Chennai, India',
      summary: 'Builds forecasting systems that people trust enough to act on.',
      links: [{ label: 'GitHub', url: 'https://github.com/aarav-example' }],
    },
    education: [{ institution: 'Example Institute of Technology Madras', degree: 'BS', field: 'Data Science and Applications', cgpa: '8.7', startDate: '2021-09', endDate: '2025-05', location: 'Chennai' }],
    experience: [{ company: 'Acme Analytics Pvt Ltd', role: 'Machine Learning Engineer', location: 'Bengaluru', startDate: '2025-06', endDate: '', bullets: ['Cut stockouts by 18% with a demand forecast for 2,400 products', 'Routed 40% of support tickets without a person'] }],
    projects: [{ title: 'Ledger Lens', projectLink: 'https://example.com/ledger-lens', repoLink: 'https://github.com/aarav-example/ledger-lens', techStack: ['Python', 'React'], startDate: '2025-01', endDate: '2025-04', bullets: ['Reads annual reports and flags unusual ratios'] }],
    skills: { languages: ['Python', 'SQL'], frameworks: ['PyTorch'], tools: ['Docker'], other: ['Forecasting'] },
  })
  resume.meta.template = template
  Object.assign(resume.meta.documentOptions, options)
  return resume
}

export const builderLink = (resume: Resume) => `/builder#data=${encodeResumeForUrl(resume)}`
export const embedLink = (resume: Resume, query = '') => `/embed/portable${query}#data=${encodeResumeForUrl(resume)}`

/** Exports from the builder and returns the file's bytes. */
export async function exportFile(page: Page, format: 'PDF' | 'DOCX' | 'JSON'): Promise<Buffer> {
  await page.getByRole('button', { name: 'Export resume' }).click()
  const download = page.waitForEvent('download')
  await page.locator('.export-dropdown').getByRole('button', { name: format }).click()
  return readFile(await (await download).path())
}

/** Resolves once nothing has scrolled for half a second, so a smooth scroll is over. */
export function scrollingStopped(page: Page): Promise<void> {
  return page.evaluate(() => new Promise<void>((resolve) => {
    const positions = () => [window.scrollY, ...[...document.querySelectorAll('body *')].map((element) => element.scrollTop)].join()
    let last = positions()
    let still = 0
    const timer = setInterval(() => {
      const now = positions()
      still = now === last ? still + 1 : 0
      last = now
      if (still < 10) return
      clearInterval(timer)
      resolve()
    }, 50)
  }))
}
