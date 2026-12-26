import { expect, test, type Page } from '@playwright/test'
import { builderLink, sampleResume } from './helpers'

const field = (page: Page, name: string) => page.locator(`[name="${name}"]`)

/** The CV as it was last saved, once the autosave has caught up. */
async function savedCv(page: Page) {
  await page.waitForTimeout(1200)
  return page.evaluate(() => JSON.parse(localStorage.getItem('cvembed:draft') ?? 'null'))
}

test('on a new CV, Fix next and its shortcut both go to the Name field', async ({ page }) => {
  await page.goto('/builder')
  await page.getByRole('button', { name: /^Fix next: / }).click()
  await expect(field(page, 'name')).toBeFocused()

  await field(page, 'location').focus()
  await page.keyboard.press('ControlOrMeta+Shift+J')
  await expect(field(page, 'name')).toBeFocused()
})

test('Fix next goes to the exact field that is wrong', async ({ page }) => {
  const resume = sampleResume()
  resume.projects[0].repoLink = 'ask me'
  await page.goto(builderLink(resume))
  await page.getByRole('button', { name: 'Fix next: Project 1 repo link must be a complete http:// or https:// URL' }).click()
  await expect(field(page, 'project-0-repo')).toBeFocused()
})

test('Basics is the first tab and leads back to the top', async ({ page }) => {
  await page.goto(builderLink(sampleResume()))
  const tabs = page.locator('.section-nav-tabs .nav-tab')
  await expect(tabs.first()).toHaveText('Basics')
  await tabs.filter({ hasText: 'Skills' }).click()
  await tabs.first().click()
  await expect(field(page, 'name')).toBeFocused()
  await expect(field(page, 'name')).toBeInViewport()
})

test('a custom link label can start with the name of a menu choice', async ({ page }) => {
  await page.goto(builderLink(sampleResume()))
  await field(page, 'link-0-label').selectOption('Other')
  await expect(field(page, 'link-0-custom-label')).toHaveValue('')
  await field(page, 'link-0-custom-label').pressSequentially('X-ray lab')
  await expect(field(page, 'link-0-custom-label')).toHaveValue('X-ray lab')
  await expect(field(page, 'link-0-label')).toHaveValue('Other')

  // Empty means the address is shown. It used to print the word "Other".
  await field(page, 'link-0-custom-label').fill('')
  await expect(field(page, 'link-0-custom-label')).toBeVisible()
  expect((await savedCv(page)).basics.links[0].label).toBe('')

  await field(page, 'link-0-label').selectOption('GitHub')
  await expect(field(page, 'link-0-custom-label')).toHaveCount(0)
  expect((await savedCv(page)).basics.links[0].label).toBe('GitHub')
})

test('removing a link keeps custom labels on the right rows', async ({ page }) => {
  const resume = sampleResume()
  resume.basics.links = [{ label: 'GitHub', url: 'https://a.example' }, { label: 'X', url: 'https://b.example' }, { label: 'LinkedIn', url: 'https://c.example' }]
  await page.goto(builderLink(resume))
  await field(page, 'link-1-label').selectOption('Other')
  await field(page, 'link-1-custom-label').fill('X')
  await page.getByRole('button', { name: 'Remove link 1' }).click()
  await expect(field(page, 'link-0-custom-label')).toHaveValue('X')
  await expect(field(page, 'link-1-custom-label')).toHaveCount(0)
})

test('skills are split on commas, kept on leaving the box, and never repeated', async ({ page }) => {
  await page.goto('/builder')
  const languages = field(page, 'skill-languages')
  await languages.fill('Python, SQL, Go')
  await field(page, 'name').focus()
  await expect(languages).toHaveValue('')
  await languages.fill('python,  Rust ')
  await languages.press('Enter')
  await expect(page.locator('.chip')).toHaveText(['Python', 'SQL', 'Go', 'Rust'])
  expect((await savedCv(page)).skills.languages).toEqual(['Python', 'SQL', 'Go', 'Rust'])
})

test('dates that cannot be read are pointed out next to the field, without blocking', async ({ page }) => {
  await page.goto(builderLink(sampleResume()))
  await expect(page.locator('.completion-done')).toBeVisible()
  await expect(page.locator('#experience-0-end-note')).toHaveText('Empty means Present')

  await field(page, 'experience-0-start').fill('last summer')
  await expect(page.locator('#experience-0-start-note')).toContainText('is not a date the CV can format')
  await expect(page.getByRole('button', { name: /^Fix next: Experience 1 start: / })).toBeVisible()
  await expect(field(page, 'experience-0-start')).toHaveAccessibleDescription(/last summer/)

  await field(page, 'experience-0-start').fill('June 2025')
  await field(page, 'experience-0-end').fill('01/2023')
  await expect(page.locator('#experience-0-end-note')).toHaveText('The end is before the start')
  expect((await savedCv(page)).experience[0].endDate).toBe('01/2023')

  await field(page, 'experience-0-end').fill('2026')
  await expect(page.locator('#experience-0-end-note')).toHaveCount(0)
  await expect(page.locator('.completion-done')).toBeVisible()
})

test('long bullets and summaries are never cut off', async ({ page }) => {
  await page.goto(builderLink(sampleResume()))
  const long = 'Led the migration of a reporting system used by forty people. '.repeat(6)
  for (const name of ['experience-0-bullet-0', 'summary']) {
    await field(page, name).fill(long)
    const hidden = await field(page, name).evaluate((box) => box.scrollHeight - box.clientHeight)
    expect(hidden, name).toBeLessThanOrEqual(1)
  }
})

for (const width of [390, 768]) {
  test(`every field is at least 16px at ${width}px, so phones do not zoom in`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto(builderLink(sampleResume()))
    await field(page, 'name').waitFor()
    const small = await page.locator('input:not([type="file"]), textarea, select').evaluateAll((fields) => fields
      .filter((element) => Number.parseFloat(getComputedStyle(element).fontSize) < 16)
      .map((element) => element.getAttribute('name') ?? element.className))
    expect(small).toEqual([])
    await expect(page.locator('meta[name="viewport"]')).not.toHaveAttribute('content', /maximum-scale|user-scalable/)
  })
}

test('fields have an outline that can be seen, and no text is tiny', async ({ page }) => {
  await page.goto(builderLink(sampleResume()))
  await field(page, 'name').waitFor()
  const { ratios, tiny } = await page.evaluate(() => {
    const luminance = (rgb: string) => {
      const [r, g, b] = rgb.match(/[\d.]+/g)!.slice(0, 3).map((value) => {
        const channel = Number(value) / 255
        return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const contrast = (a: string, b: string) => {
      const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
      return (light + 0.05) / (dark + 0.05)
    }
    const style = getComputedStyle(document.querySelector('input[name="name"]')!)
    const panel = getComputedStyle(document.querySelector('#section-basics .panel')!).backgroundColor
    const card = getComputedStyle(document.querySelector('.card')!).backgroundColor
    return {
      ratios: [style.backgroundColor, panel, card].map((background) => contrast(style.borderTopColor, background)),
      tiny: [...document.querySelectorAll('.app-shell *')]
        .filter((element) => !element.closest('.resume-template') && [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent!.trim()))
        .filter((element) => Number.parseFloat(getComputedStyle(element).fontSize) < 11)
        .map((element) => element.className),
    }
  })
  for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(3)
  expect(tiny).toEqual([])
})
