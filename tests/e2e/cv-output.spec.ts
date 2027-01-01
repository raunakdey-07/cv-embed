import { expect, test, type Page } from '@playwright/test'
import type { DocumentOptions, Resume } from '../../src/types/resume'
import { builderLink, embedLink, sampleResume } from './helpers'

const px = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize))

for (const template of ['minimal', 'compact'] as Resume['meta']['template'][]) {
  for (const width of [905, 1024, 1101, 1280, 1440]) {
    test(`dates stay on the paper: ${template} at ${width}px`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'sets its own width')
      await page.setViewportSize({ width, height: 900 })
      await page.goto(builderLink(sampleResume({}, template)))
      await page.locator('.resume-row-meta').first().waitFor()
      const overflow = await page.locator('.resume-row').evaluateAll((rows) => rows.map((row) => {
        const date = row.querySelector('.resume-row-meta')!
        const text = document.createRange()
        text.selectNodeContents(date)
        return text.getBoundingClientRect().right - row.getBoundingClientRect().right
      }))
      expect(Math.max(...overflow)).toBeLessThanOrEqual(0.5)
    })
  }
}

test('Size means the same at every density', async ({ page }) => {
  for (const density of ['compact', 'comfortable', 'relaxed'] as DocumentOptions['density'][]) {
    const sizes: number[] = []
    for (const fontSize of ['small', 'normal', 'large'] as DocumentOptions['fontSize'][]) {
      await page.goto('about:blank')
      await page.goto(embedLink(sampleResume({ density, fontSize })))
      sizes.push(await px(page, '.resume-template p'))
    }
    expect(sizes, density).toEqual([12, 13, 14])
  }
})

test('fontScale scales body text and headings together', async ({ page }) => {
  await page.goto(embedLink(sampleResume()))
  const body = await px(page, '.resume-template p')
  const name = await px(page, '.resume-template h1')
  await page.goto('about:blank')
  await page.goto(embedLink(sampleResume(), '?fontScale=1.25'))
  expect(await px(page, '.resume-template p')).toBeCloseTo(body * 1.25, 1)
  expect(await px(page, '.resume-template h1')).toBeCloseTo(name * 1.25, 1)
})

test('an embed shows only the paper, on light and dark hosts', async ({ page }) => {
  await page.goto('/example-host.html')
  const src = embedLink(sampleResume(), '?radius=12')
  for (const scheme of ['light', 'dark']) {
    await page.setContent(`<body style="margin:0;background:rgb(200, 30, 90);color-scheme:${scheme}"><iframe src="${src}" style="border:0;width:600px;height:900px;color-scheme:light"></iframe>`)
    const frame = page.frameLocator('iframe')
    await frame.locator('.resume-template').waitFor()
    const layers = await frame.locator('.resume-template').evaluate((paper) => {
      const seen: string[] = []
      for (let node = paper.parentElement; node; node = node.parentElement) {
        const { backgroundColor, borderTopWidth } = getComputedStyle(node)
        seen.push(`${backgroundColor} ${borderTopWidth}`)
      }
      const box = paper.getBoundingClientRect()
      return { seen: [...new Set(seen)], left: box.left, top: box.top, radius: getComputedStyle(paper).borderTopLeftRadius }
    })
    expect(layers).toEqual({ seen: ['rgba(0, 0, 0, 0) 0px'], left: 0, top: 0, radius: '12px' })
  }
})

test('a link typed without https is on the CV and opens the right page', async ({ page }) => {
  const resume = sampleResume()
  resume.basics.links = [{ label: 'LinkedIn', url: 'linkedin.com/in/me' }]
  await page.goto(embedLink(resume))
  await expect(page.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://linkedin.com/in/me')
})

test('empty parts leave no placeholder words on the CV', async ({ page }) => {
  const resume = sampleResume()
  resume.education[0].institution = ''
  resume.experience[0].role = ''
  resume.projects[0].title = ''
  await page.goto(embedLink(resume))
  const paper = page.locator('.resume-template')
  await expect(paper).toContainText(resume.experience[0].company)
  await expect(paper).not.toContainText(/Institution|Role/)
  await expect(paper).not.toContainText(`, ${resume.experience[0].company}`)
  await expect(paper.locator('strong', { hasText: /^Project$/ })).toHaveCount(0)
})

for (const path of ['builder', 'embed'] as const) {
  test(`printing the ${path} prints the CV and nothing else`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'only Chromium can print from a test')
    const resume = sampleResume()
    // This project is CV-Embed itself, and its name below should only match the interface.
    resume.projects = resume.projects.filter(({ title }) => title !== 'CV-Embed')
    await page.goto(path === 'builder' ? builderLink(resume) : embedLink(resume))
    await page.locator('body').getByText(resume.basics.name).or(page.locator('input[name="name"]')).first().waitFor()

    // The state the browser captures: print styles on, after beforeprint.
    await page.emulateMedia({ media: 'print' })
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
    const visible = await page.locator('body').innerText()
    expect(visible.trim().startsWith(resume.basics.name)).toBe(true)
    expect(visible).not.toMatch(/Resume Readiness|CV-Embed|Import|Preview|Open in Builder/i)
    expect((await page.pdf({ format: 'A4' })).length).toBeGreaterThan(5_000)

    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))
    await page.emulateMedia({ media: null })
    await expect(page.locator('.print-sheet')).toHaveCount(0)
  })
}
