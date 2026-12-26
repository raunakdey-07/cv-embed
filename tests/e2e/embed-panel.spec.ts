import { test, expect } from '@playwright/test'
import { builderLink, sampleResume, scrollingStopped } from './helpers'

test('embed panel: one snippet at a time, copied whole, and the live preview works', async ({ page, context, isMobile, browserName }) => {
  test.skip(isMobile || browserName !== 'chromium', 'reads the clipboard')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])

  const requestUrls: string[] = []
  page.on('request', (request) => requestUrls.push(request.url()))

  await page.goto('/builder')
  await expect(page.locator('.completion-strip')).toBeVisible()

  await page.locator('.header-embed-btn').click()
  const dialog = page.getByRole('dialog', { name: 'Show this CV on a website' })
  await expect(dialog).toBeVisible()

  // Shareable link points at /embed/portable with data.
  const shareLink = dialog.locator('a[aria-label="Open embed URL"]')
  const href = await shareLink.getAttribute('href')
  expect(href).toContain('/embed/portable?')
  expect(href).toContain('#data=')
  expect(href).not.toContain('?data=')

  // One snippet at a time. The CV inside it is shortened on screen, and whole
  // when copied.
  for (const [name, expected] of [['HTML', '<iframe src='], ['React', 'style={{'], ['All', 'CV-Embed Integration Pack'], ['SDK', 'CVEmbed.render(']]) {
    await dialog.getByRole('button', { name, exact: true }).click()
    await expect(dialog.locator('.embed-snippet-code')).toHaveCount(1)
    await expect(dialog.locator('.embed-snippet-code')).toContainText(expected)
  }
  expect((await dialog.locator('.embed-snippet-code').textContent())!.length).toBeLessThan(900)
  await dialog.getByRole('button', { name: 'Copy SDK code' }).click()
  await expect(dialog.getByRole('status')).toHaveText('SDK code copied.')
  const sdkCode = await page.evaluate(() => navigator.clipboard.readText())
  expect(sdkCode).toContain('resumeData:')
  expect(sdkCode).not.toContain('resumeId:')

  const sdkHost = await page.context().newPage()
  await sdkHost.goto('/builder')
  await sdkHost.evaluate(() => {
    document.getElementById('root')!.innerHTML = '<div id="resume-container"></div>'
  })
  await sdkHost.addScriptTag({ url: new URL('/sdk.js?v=2', sdkHost.url()).toString() })
  const inlineSdk = sdkCode.match(/<script>\n([\s\S]*?)<\/script>/)?.[1]
  expect(inlineSdk).toBeTruthy()
  await sdkHost.evaluate((code) => window.eval(code), inlineSdk!)
  await expect(sdkHost.frameLocator('iframe').locator('.resume-template')).toBeVisible({ timeout: 15_000 })
  await sdkHost.close()

  // Live preview iframe renders the actual resume (open the collapsed <details> first).
  await dialog.locator('.embed-preview-details summary').click()
  const frame = page.frameLocator('.embed-preview-frame')
  await expect(frame.locator('.resume-template')).toBeVisible({ timeout: 15_000 })
  expect(requestUrls.some((url) => url.includes('/embed/portable'))).toBe(true)
  expect(requestUrls.some((url) => url.includes('data='))).toBe(false)

  // A height out of range is corrected when the field is left, not while typing.
  await dialog.locator('input[name="embed-height"]').fill('90')
  await dialog.locator('input[name="embed-height"]').blur()
  await expect(dialog.locator('input[name="embed-height"]')).toHaveValue('600')
})

test('no field changes its height while the dialog is open', async ({ page }) => {
  await page.goto(builderLink(sampleResume()))
  await page.locator('select[name="link-0-label"]').waitFor()
  const heights = () => page.evaluate(() => [...document.querySelectorAll('.left-pane :is(input:not([type="checkbox"]), select, textarea)')]
    .map((field) => (field as HTMLElement).offsetHeight))
  const before = await heights()
  await page.locator('.header-embed-btn').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(await heights()).toEqual(before)

  // Fields next to each other line up.
  const height = (name: string) => page.locator(`[name="${name}"]`).evaluate((field) => (field as HTMLElement).offsetHeight)
  expect(await height('link-0-label')).toBe(await height('link-0-url'))
})

test('embed dialog fits the screen, and closing it returns to the same place', async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 390, height: 844 } : { width: 1440, height: 900 })
  await page.goto(builderLink(sampleResume()))
  await page.locator('.nav-tab', { hasText: 'Projects' }).click()
  await expect(page.locator('input[name="project-0-title"]')).toBeFocused()
  await scrollingStopped(page)
  const before = await page.evaluate(() => window.scrollY)

  await page.locator('.header-embed-btn').click()
  const dialog = page.getByRole('dialog')
  const box = (await dialog.boundingBox())!
  expect(box.height).toBeLessThanOrEqual(isMobile ? 844 : 900)
  expect(await dialog.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeLessThanOrEqual(1)
  await expect(dialog.getByRole('button', { name: 'Copy HTML code' })).toBeInViewport({ ratio: 1 })

  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('.header-embed-btn')).toBeFocused()
  expect(await page.evaluate(() => window.scrollY)).toBe(before)
})
