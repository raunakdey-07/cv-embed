import { expect, test, type Page } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import type { DocumentOptions, Resume } from '../../src/types/resume'
import { builderLink, exportFile, sampleResume } from './helpers'

/** Several pages, with the things that are hard to wrap: hyphens, long addresses, typed line breaks. */
function fullResume(options: Partial<DocumentOptions> = {}, template: Resume['meta']['template'] = 'minimal'): Resume {
  const resume = sampleResume(options, template)
  const { showSections } = resume.meta.documentOptions
  for (const id of Object.keys(showSections) as Array<keyof typeof showSections>) showSections[id] = true

  resume.basics.summary = 'Cross-functional, detail-oriented engineer; built real-time, low-latency, fault-tolerant data-processing pipelines for client-facing and back-office teams.\nSecond line, typed on purpose.   Three spaces before this.'
  resume.basics.links.push({ label: 'Portfolio', url: 'https://portfolio.example.com/raunak-dey' })
  const [job] = resume.experience
  resume.experience = ['', ' Europe', ' Labs'].map((suffix) => ({
    ...job,
    company: `${job.company}${suffix}`,
    bullets: [
      'Cut stockouts by 18% with a demand forecast for 2,400 products, checked every week against what the shops really sold and corrected by the planners',
      ...job.bullets,
    ],
  }))
  resume.experience[0].role = 'Senior Principal Machine Learning Platform and Infrastructure Engineer (Forecasting, Search and Recommendations)'
  resume.experience[0].bullets.push('Wrote https://example.com/a/very/long/path/that/keeps-going/with-hyphens/and_underscores/until/it/does/not/fit/on/one/line?query=string for the team')
  const [project] = resume.projects
  resume.projects = ['', ' II', ' III'].map((suffix) => ({ ...project, title: `${project.title}${suffix}` }))
  resume.skills.tools = 'Docker Kubernetes Airflow dbt Terraform Grafana Prometheus PostgreSQL BigQuery Snowflake Spark Kafka Redis FastAPI'.split(' ')
  resume.certifications = [{ title: 'Example Cloud Practitioner', issuer: 'Example Cloud', date: '2024-05', credentialId: 'EC-1', credentialUrl: '' }]
  resume.accomplishments = [{ title: 'Winner, Forecasting Challenge', organization: 'Example Society', location: 'Pune', startDate: '2023-02', endDate: '2023-03', bullets: ['First of 412 teams'] }]
  resume.activities = [{ role: 'Captain', organization: 'Chess club', location: 'Chennai', startDate: '2022', endDate: '2024', referenceUrl: 'https://example.com/ref' }]
  resume.volunteering = [{ role: 'Tutor', organization: 'Example Trust', location: 'Chennai', startDate: '2021-01', endDate: '', bullets: ['Taught reading and arithmetic to children between eight and twelve on Saturday mornings'] }]
  resume.publications = [{ title: 'On Ledgers and the People Who Read Them: a Field Study', venue: 'Example Journal of Forecasting', date: '2025-03', url: 'https://doi.org/10.0000/example.2025.03.001' }]
  return resume
}

interface Glyphs { page: number; x: number; y: number; text: string }

/** Joins pieces that share a line, column by column, and drops the spaces. */
function toLines(glyphs: Glyphs[], columnStart: number) {
  const lines: Array<{ page: number; column: number; y: number; pieces: Glyphs[] }> = []
  for (const glyph of glyphs) {
    const column = glyph.x >= columnStart ? 1 : 0
    let line = lines.find((other) => other.page === glyph.page && other.column === column && Math.abs(other.y - glyph.y) < 4)
    if (!line) lines.push(line = { page: glyph.page, column, y: glyph.y, pieces: [] })
    line.pieces.push(glyph)
  }
  return lines
    .sort((a, b) => a.page - b.page || a.column - b.column || a.y - b.y)
    .map(({ page, y, pieces }) => ({
      page,
      y,
      text: pieces.sort((a, b) => a.x - b.x).map((piece) => piece.text).join('').replace(/\s/g, '').toLowerCase(),
    }))
}

const PAGE = { width: 595.28, height: 841.89 }

const readPreview = (page: Page) => page.evaluate(async ({ width, height }) => {
  const paper = document.querySelector('.cv-paper')!
  // On a phone the page slides in, and Safari keeps moving it while this function
  // runs. The letters read last would then be lower than the first ones.
  await Promise.all(document.getAnimations()
    .filter(({ effect }) => (effect as KeyframeEffect).target?.contains(paper))
    .map((animation) => animation.finished))
  const origin = paper.getBoundingClientRect()
  const scale = origin.width / width
  // Two sheets are 18 points apart.
  const pitch = height + 18
  const glyphs: Array<{ page: number; x: number; y: number; text: string }> = []
  const canvas = document.createElement('canvas').getContext('2d')!
  const walker = document.createTreeWalker(paper, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    const { fontWeight, fontSize, fontFamily } = getComputedStyle(node.parentElement!)
    canvas.font = `${fontWeight} ${fontSize} ${fontFamily}`
    const { fontBoundingBoxAscent: above, fontBoundingBoxDescent: below } = canvas.measureText('x')
    for (const { index, 0: text } of node.data.matchAll(/\S/g)) {
      const range = document.createRange()
      range.setStart(node, index)
      range.setEnd(node, index + 1)
      // Safari also reports where the character before it ended, without a width.
      const box = [...range.getClientRects()].filter((rect) => rect.width > 0).at(-1)!
      // The foot of the letter, which is also what the PDF reports.
      const y = (box.top + box.height * above / (above + below) - origin.top) / scale
      const sheet = Math.floor(y / pitch)
      glyphs.push({ page: sheet, x: (box.left - origin.left) / scale, y: y - sheet * pitch, text })
    }
  }
  return glyphs
}, PAGE)

async function readPdf(bytes: Buffer): Promise<Glyphs[]> {
  const pdf = await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise
  const glyphs: Glyphs[] = []
  for (let page = 0; page < pdf.numPages; page += 1) {
    const { items } = await (await pdf.getPage(page + 1)).getTextContent()
    for (const item of items) {
      if ('str' in item && item.str.trim()) glyphs.push({ page, x: item.transform[4], y: PAGE.height - item.transform[5], text: item.str })
    }
  }
  return glyphs
}

const longEntry = fullResume()
longEntry.experience[1].bullets = Array.from({ length: 34 }, (_, index) =>
  `Point ${index + 1}: moved the nightly forecast from one shared laptop to a scheduled job, with alerts, a dashboard and a written guide`)

const cases: Record<string, Resume> = {
  'one page': sampleResume(),
  'every section': fullResume(),
  'small and tight': fullResume({ fontFamily: 'clash', fontSize: 'small', density: 'compact', lineHeight: 'tight', bulletStyle: 'dash', linkDisplay: 'url' }),
  'large and relaxed': fullResume({ fontFamily: 'instrumentserif', fontSize: 'large', density: 'relaxed', lineHeight: 'relaxed', sectionHeadingStyle: 'bold', headerAlignment: 'left' }),
  'monospace, minimal headings': fullResume({ fontFamily: 'spacegrotesk', sectionHeadingStyle: 'minimal' }),
  'two columns': fullResume({}, 'compact'),
  // In these two, an entry changes page as soon as the top of the CV is 1 or 2 points off.
  'small type, relaxed spacing': fullResume({ fontFamily: 'helvetica', fontSize: 'small', density: 'relaxed' }),
  'large type, relaxed lines': fullResume({ fontFamily: 'helvetica', fontSize: 'large', lineHeight: 'relaxed', sectionHeadingStyle: 'bold' }),
  'one entry over several pages': longEntry,
}

for (const [name, resume] of Object.entries(cases)) {
  test(`the preview and the PDF have the same lines on the same pages: ${name}`, async ({ page, isMobile }) => {
    await page.goto(builderLink(resume))
    await page.locator('input[name="name"]').waitFor()
    // Long bullets once made the form wider than a phone.
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
    if (isMobile) await page.getByRole('button', { name: 'Preview' }).click()
    await page.locator('.cv-paper h1').waitFor()
    await page.evaluate(() => document.fonts.ready)

    // The right column of Compact starts here. The name above it is centred.
    const twoColumns = resume.meta.template === 'compact'
    const split = ({ page: sheet, y }: Glyphs) => twoColumns && (sheet > 0 || y > 95)
    const arrange = (glyphs: Glyphs[]) => [
      ...toLines(glyphs.filter((glyph) => !split(glyph)), Infinity),
      ...toLines(glyphs.filter(split), 350),
    ]
    const preview = arrange(await readPreview(page))
    const pdf = arrange(await readPdf(await exportFile(page, 'PDF')))

    expect(preview.map(({ page: sheet, text }) => `${sheet + 1}: ${text}`)).toEqual(pdf.map(({ page: sheet, text }) => `${sheet + 1}: ${text}`))
    // Browsers and PDFs place letters a little differently inside a line, and more so
    // in the large name. Beyond that, the spacing or a page break has drifted.
    const offsets = pdf.map((line, index) => line.y - preview[index].y)
    expect(Math.max(...offsets) - Math.min(...offsets)).toBeLessThan(3)
    const pages = pdf.at(-1)!.page + 1
    await expect(page.locator('.page-indicator')).toHaveText(pages === 1 ? '1 page, A4' : `${pages} pages, A4`)
  })
}

test('on a phone the page keeps its shape, and a double tap shows it at reading size', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only')
  await page.goto(builderLink(fullResume()))
  await page.getByRole('button', { name: 'Preview' }).click()
  const sheet = page.locator('.cv-sheet').first()
  const fitted = (await sheet.boundingBox())!
  expect(fitted.width).toBeLessThanOrEqual(page.viewportSize()!.width)
  expect(fitted.height / fitted.width).toBeCloseTo(PAGE.height / PAGE.width, 2)

  await page.locator('.cv-paper h2', { hasText: 'Experience' }).dblclick()
  await expect(page.getByRole('button', { name: 'Read' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.cv-paper h2', { hasText: 'Experience' })).toBeInViewport()
  expect((await sheet.boundingBox())!.width).toBeGreaterThan(700)
  // Only the desk scrolls sideways, never the app around it.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)

  await page.getByRole('button', { name: 'Page', exact: true }).click()
  expect((await sheet.boundingBox())!.width).toBeCloseTo(fitted.width, 0)
})

test('on a phone the page has its final size as soon as the zoom changes', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only')
  await page.goto(builderLink(sampleResume()))
  await page.getByRole('button', { name: 'Preview' }).click()
  const fitted = (await page.locator('.cv-sheet').first().boundingBox())!.width
  await page.getByRole('button', { name: 'Read' }).click()
  await expect(page.getByRole('button', { name: 'Read' })).toHaveAttribute('aria-pressed', 'true')

  // Measured in the same task as the click, before the browser draws a frame.
  // A size that is corrected a frame later is seen as a jump.
  const atOnce = await page.getByRole('button', { name: 'Page', exact: true }).evaluate(async (button) => {
    (button as HTMLButtonElement).click()
    await Promise.resolve()
    return document.querySelector('.cv-sheet')!.getBoundingClientRect().width
  })
  expect(atOnce).toBeCloseTo(fitted, 0)
})

test('on a phone the format can be changed with the page in view', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only')
  await page.goto(builderLink(sampleResume()))
  await page.getByRole('button', { name: 'Preview' }).click()
  await page.getByRole('button', { name: 'Format' }).click()
  const sheet = page.getByRole('dialog', { name: 'Format' })
  await sheet.getByLabel('Header Alignment').selectOption('left')
  await expect(page.locator('.cv-paper .resume-template')).toHaveClass(/header-left/)
  await expect(page.locator('.cv-paper h1')).toBeInViewport()
  await sheet.getByRole('button', { name: 'Done' }).click()
  await expect(sheet).toHaveCount(0)
})
