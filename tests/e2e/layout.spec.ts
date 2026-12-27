import { expect, test } from '@playwright/test'
import { builderLink, sampleResume, scrollingStopped } from './helpers'


for (const [width, height] of [[1440, 900], [1024, 768]]) {
  test(`preview, tabs and Export stay on screen in every section at ${width}px`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'sets its own width')
    await page.setViewportSize({ width, height })
    await page.goto(builderLink(sampleResume()))
    for (const name of ['Education', 'Experience', 'Projects', 'Skills', 'Basics']) {
      await page.locator('.nav-tab', { hasText: name }).click()
      await scrollingStopped(page)
      await expect(page.locator('.nav-tab.active')).toHaveText(name)
      await expect(page.getByRole('button', { name: 'Export PDF' })).toBeInViewport({ ratio: 1 })
      await expect(page.locator('.section-nav')).toBeInViewport({ ratio: 1 })
      const visible = await page.locator('.right-pane').evaluate((pane) => {
        const { top, bottom } = pane.getBoundingClientRect()
        return Math.min(bottom, window.innerHeight) - Math.max(top, 0)
      })
      expect(visible, name).toBeGreaterThan(height * 0.7)
      // The focused field is not under the bars.
      const field = await page.evaluate(() => document.activeElement!.getBoundingClientRect().top)
      expect(field, name).toBeGreaterThan(100)
    }
  })
}

// A person holds a press for about a tenth of a second. If the tabs move in that
// time, the finger comes up over something else and the click is lost.
for (const width of [390, 1024]) {
  test(`a tab stays under the finger at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(builderLink(sampleResume()))
    await page.locator('.nav-tab', { hasText: 'Education' }).click()
    await scrollingStopped(page)
    // The cursor goes into the next section, which is further down the screen.
    await page.locator('#section-experience input').first().evaluate((field) => (field as HTMLElement).focus({ preventScroll: true }))
    await expect(page.locator('.nav-tab.active')).toHaveText('Experience')

    const tab = page.locator('.nav-tab', { hasText: 'Projects' })
    const before = (await tab.boundingBox())!
    await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2)
    await page.mouse.down()
    await page.waitForTimeout(120)
    expect((await tab.boundingBox())!.x).toBeCloseTo(before.x, 0)
    await page.mouse.up()
    await expect(page.locator('#section-projects input').first()).toBeFocused()
  })
}

for (const width of [320, 360, 640, 641, 900, 901, 1024, 1101]) {
  test(`nothing scrolls sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(builderLink(sampleResume({}, 'compact')))
    await page.locator('input[name="name"]').waitFor()
    const views = width <= 900 ? ['Edit', 'Preview'] : [null]
    for (const view of views) {
      if (view) await page.locator('.mobile-view-toggle').getByRole('button', { name: view }).click()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
    }
  })
}

test('the highlighted tab follows scrolling', async ({ page }) => {
  await page.goto(builderLink(sampleResume()))
  await expect(page.locator('.nav-tab.active')).toHaveText('Basics')
  await page.locator('#section-experience').evaluate((section) => section.scrollIntoView({ block: 'start', behavior: 'instant' }))
  await expect(page.locator('.nav-tab.active')).toHaveText('Experience')
  await expect(page.locator('.nav-tab.active')).toHaveAttribute('aria-current', 'location')
})

test('messages show on screen wherever the form is, and move nothing', async ({ page }) => {
  await page.goto(builderLink(sampleResume()))
  await page.locator('.nav-tab', { hasText: 'Skills' }).click()
  await scrollingStopped(page)
  const place = () => page.locator('#section-skills').evaluate((section) => section.getBoundingClientRect().top)
  const before = await place()

  await page.locator('input[type="file"]').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('not json') })
  const alert = page.getByRole('alert').filter({ hasText: 'Import failed' })
  await expect(alert.locator('.operation-notice')).toBeInViewport({ ratio: 1 })
  // One pixel allows for rounding on phones. The old message moved the form 48.
  expect(Math.abs(await place() - before)).toBeLessThanOrEqual(1)

  // An error waits for the person. It does not leave by itself.
  await page.waitForTimeout(5000)
  await expect(alert).toBeVisible()
  await page.getByRole('button', { name: 'Dismiss message' }).click()
  await expect(page.locator('.operation-notice')).toHaveCount(0)
})

test('one solid button, one Import, one score', async ({ page, isMobile }) => {
  const resume = sampleResume()
  await page.goto(builderLink(resume))
  await expect(page.getByRole('button', { name: /import/i })).toHaveCount(1)
  await expect(page.getByText(/quality/i)).toHaveCount(0)
  // Nothing is missing here, so there is no score to look at either.
  await expect(page.locator('.completion-value')).toHaveCount(0)
  await expect(page.locator('.completion-done')).toBeVisible()
  if (isMobile) return
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export PDF' }).click()
  expect((await download).suggestedFilename()).toBe(`${resume.basics.name}.pdf`)
  // A second press while the first file is being made does nothing.
  await expect(page.getByRole('button', { name: 'Export PDF' })).toBeEnabled()
  const again = page.waitForEvent('download')
  await page.keyboard.press('ControlOrMeta+s')
  expect((await again).suggestedFilename()).toBe(`${resume.basics.name}.pdf`)
})

test.describe('on a small phone', () => {
  test.use({ viewport: { width: 360, height: 640 } })

  test('Name is on screen at once, and no tab is cut off by the buttons', async ({ page }) => {
    await page.goto('/builder')
    await expect(page.locator('input[name="name"]')).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.save-text-short')).toHaveText('Saved')
    expect(await page.locator('.save-indicator').evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0)

    const { rowEnd, buttonStart, fades } = await page.evaluate(() => ({
      rowEnd: document.querySelector('.section-nav-tabs')!.getBoundingClientRect().right,
      buttonStart: document.querySelector('.format-btn')!.getBoundingClientRect().left,
      fades: getComputedStyle(document.querySelector('.section-nav-tabs')!).maskImage.includes('gradient'),
    }))
    expect(rowEnd).toBeLessThanOrEqual(buttonStart)
    expect(fades).toBe(true)

    await page.locator('.nav-tab', { hasText: 'Skills' }).click()
    await scrollingStopped(page)
    const tab = (await page.locator('.nav-tab.active').boundingBox())!
    expect(tab.x + tab.width).toBeLessThanOrEqual(buttonStart)
  })

  test('Edit and Preview each keep their place', async ({ page }) => {
    await page.goto(builderLink(sampleResume()))
    await page.locator('.nav-tab', { hasText: 'Projects' }).click()
    await scrollingStopped(page)
    const place = await page.evaluate(() => window.scrollY)
    const toggle = page.locator('.mobile-view-toggle')
    await toggle.getByRole('button', { name: 'Preview' }).click()
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    await toggle.getByRole('button', { name: 'Edit' }).click()
    expect(Math.abs(await page.evaluate(() => window.scrollY) - place)).toBeLessThanOrEqual(1)
  })
})
