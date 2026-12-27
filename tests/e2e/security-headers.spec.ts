import { expect, test, type Page } from '@playwright/test'
import { builderLink, embedLink, sampleResume } from './helpers'

// Only the built site sends the headers in vercel.json. CI always tests that
// one. Locally, run with E2E_TARGET=build.
test.skip(!process.env.CI && process.env.E2E_TARGET !== 'build', 'needs the production build')

const policy = async (page: Page, path: string) => (await page.request.get(path)).headers()['content-security-policy'] ?? ''

/** Everything the policy stopped, in every frame, from the first script on. */
async function recordBlocked(page: Page): Promise<string[]> {
  const blocked: string[] = []
  await page.exposeFunction('reportBlocked', (entry: string) => { blocked.push(entry) })
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      void (window as unknown as { reportBlocked: (entry: string) => void })
        .reportBlocked(`${event.violatedDirective} ${event.blockedURI} ${event.sourceFile}:${event.lineNumber}`)
    })
  })
  return blocked
}

test('only embeds may be framed, and a missing build file is a 404', async ({ page }) => {
  expect(await policy(page, '/builder')).toContain("frame-ancestors 'self'")
  expect(await policy(page, '/embed/portable')).toContain("script-src 'self'")
  expect(await policy(page, '/embed/portable')).not.toContain('frame-ancestors')
  // An old page asks for files from before a deployment. HTML in their place
  // would be a confusing syntax error instead of a "reload" message.
  expect((await page.request.get('/assets/gone.js')).status()).toBe(404)
})

test('the policy stops outside and inline scripts', async ({ page }) => {
  const blocked = await recordBlocked(page)
  await page.goto('/builder')
  await page.evaluate(() => {
    const inline = document.createElement('script')
    inline.textContent = 'window.__ran = true'
    const outside = document.createElement('script')
    outside.src = 'https://example.com/x.js'
    document.head.append(inline, outside)
  })
  await expect.poll(() => blocked.length).toBe(2)
  expect(await page.evaluate(() => '__ran' in window)).toBe(false)
})

test('nothing the site does itself is stopped', async ({ page }) => {
  const blocked = await recordBlocked(page)
  await page.goto(builderLink(sampleResume({ fontFamily: 'clash' })))

  for (const format of ['PDF', 'DOCX']) {
    await page.getByRole('button', { name: 'Export resume' }).click()
    const download = page.waitForEvent('download')
    await page.locator('.export-dropdown button', { hasText: format }).click()
    await download
  }
  await page.goto(embedLink(sampleResume()))
  await expect(page.locator('.resume-template')).toBeVisible()
  for (const path of ['/example-host.html', '/sdk-playground.html']) {
    await page.goto(path)
    await expect(page.frameLocator('iframe').first().locator('.resume-template').first()).toBeVisible()
  }
  expect(blocked).toEqual([])
})
