import { expect, test } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import type { DocumentOptions } from '../../src/types/resume'
import { builderLink, exportFile, sampleResume } from './helpers'

/** Reads the text a person would copy, or an applicant tracking system would parse. */
async function readPdf(bytes: Buffer) {
  const pdf = await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise
  const runs: string[] = []
  for (let number = 1; number <= pdf.numPages; number += 1) {
    const content = await (await pdf.getPage(number)).getTextContent()
    for (const item of content.items) if ('str' in item) runs.push(item.str)
  }
  const info = (await pdf.getMetadata()).info as Record<string, unknown>
  return { pages: pdf.numPages, text: runs.join(' '), info, language: info.Language }
}

/** Every word that a scanner should find: names, titles, places, skills and bullets. */
function wordsOf(value: unknown): string[] {
  if (typeof value === 'string') return value.split(/[\s,]+/).filter(Boolean)
  return value && typeof value === 'object' ? Object.values(value).flatMap(wordsOf) : []
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => String.fromCodePoint(from + index))
// Everything the export accepts, apart from spaces and the soft hyphen.
const SUPPORTED = [...range(0x21, 0x7e), ...range(0xa1, 0xac), ...range(0xae, 0xff), ...'–—‘’“”•…™€']
const FONTS: DocumentOptions['fontFamily'][] = ['satoshi', 'clash', 'spacegrotesk', 'instrumentserif', 'helvetica', 'times']

for (const fontFamily of FONTS) {
  test(`every word and supported character survives a PDF export in ${fontFamily}`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'the file does not depend on the screen')
    const resume = sampleResume({ fontFamily })
    resume.basics.summary = `start ${SUPPORTED.join(' ')} end`

    await page.goto(builderLink(resume))
    const { text, language } = await readPdf(await exportFile(page, 'PDF'))
    expect(language).toBe('en')

    // Resume scanners look for whole words: "PostgreSQL", not "Postgre SQL".
    const { basics: { name, headline, email }, education, experience, projects, skills } = resume
    const read = new Set(text.split(/[\s,:|]+/))
    const written = [
      name, headline, email, skills,
      education.map(({ institution, degree, field, location }) => [institution, degree, field, location]),
      experience.map(({ company, role, location, bullets }) => [company, role, location, bullets]),
      projects.map(({ title, techStack, bullets }) => [title, techStack, bullets]),
    ]
    expect(wordsOf(written).filter((word) => !read.has(word))).toEqual([])

    const summary = text.slice(text.indexOf('start '), text.indexOf(' end')).split(/\s+/).filter(Boolean).slice(1)
    // The reader reports the micro sign as the Greek letter it looks like.
    expect(summary).toEqual(SUPPORTED.map((character) => (character === '\u00b5' ? '\u03bc' : character)))
  })
}

test('the PDF carries the headings, order and details the preview shows', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the file does not depend on the screen')
  const resume = sampleResume({ sectionHeadingStyle: 'bold' })
  const { basics: { name }, experience: [job] } = resume
  await page.goto(builderLink(resume))
  const { pages, text, info } = await readPdf(await exportFile(page, 'PDF'))

  expect(pages).toBe(1)
  expect(info).toMatchObject({ Title: `${name} - CV`, Author: name })
  // Bold Titles keeps the case it has on screen.
  const order = [name, 'Summary', 'Education', 'Experience', `${job.role}, ${job.company}`, 'Projects', 'Skills']
  const positions = order.map((heading) => text.indexOf(heading))
  expect(positions.every((position) => position >= 0), text).toBe(true)
  expect(positions).toEqual([...positions].sort((a, b) => a - b))
})
