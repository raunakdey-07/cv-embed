import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { encodeResumeForUrl, normalizeResume } from '../../src/lib/utils'
import type { DocumentOptions, Resume } from '../../src/types/resume'

/** The CV that visitors see on the example pages. */
const demo = JSON.parse(readFileSync('public/demo-resume.json', 'utf8')) as unknown

/** One page, with something in every section that is on by default. */
export function sampleResume(options: Partial<DocumentOptions> = {}, template: Resume['meta']['template'] = 'minimal'): Resume {
  const resume = normalizeResume(structuredClone(demo))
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
