import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { builderLink, embedLink, sampleResume } from './helpers'

/** The automatic part of WCAG 2.2 AA. docs/MANUAL_CHECKS.md has the rest. */
async function expectAccessible(page: Page, within = 'html'): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .include(within)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(' ')).join(', ')}`)).toEqual([])
}

test.use({ reducedMotion: 'reduce' })

test('a new CV', async ({ page }) => {
  await page.goto('/builder')
  await expectAccessible(page)
})

test('a full CV with every section, and with mistakes in it', async ({ page }) => {
  const resume = sampleResume()
  for (const key of Object.keys(resume.meta.documentOptions.showSections)) {
    resume.meta.documentOptions.showSections[key as keyof typeof resume.meta.documentOptions.showSections] = true
  }
  resume.experience[0].startDate = 'last summer'
  resume.basics.links[0].url = 'nowhere'
  resume.volunteering = [{ role: 'Tutor', organization: 'Example Trust', location: '', startDate: '', endDate: '', bullets: ['Taught reading'] }]
  resume.publications = [{ title: 'On Ledgers', venue: 'Example Journal', date: '2025', url: '' }]
  await page.goto(builderLink(resume))
  await expectAccessible(page)
})

test('the embed dialog, and the export menu', async ({ page }) => {
  await page.goto(builderLink(sampleResume()))
  await page.locator('.header-embed-btn').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expectAccessible(page)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Export resume' }).click()
  await expect(page.locator('.export-dropdown')).toBeVisible()
  // Only the menu: while it is open, it covers part of what lies under it.
  await expectAccessible(page, '.export-menu')
})

test('the format options and section order', async ({ page }) => {
  await page.goto(builderLink(sampleResume()))
  await page.locator('.format-btn').first().click()
  await expectAccessible(page)
})

for (const template of ['minimal', 'compact'] as const) {
  test(`an embedded CV in the ${template} template`, async ({ page }) => {
    await page.goto(embedLink(sampleResume({}, template)))
    await expect(page.locator('.resume-template')).toBeVisible()
    await expectAccessible(page)
  })
}

test('an embed without a CV, a page that does not exist, and the examples', async ({ page }) => {
  for (const path of ['/embed/portable', '/nowhere', '/example-host.html', '/sdk-playground.html']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await expectAccessible(page)
  }
})
