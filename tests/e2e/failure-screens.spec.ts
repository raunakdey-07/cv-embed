import { expect, test } from '@playwright/test'

test('a screen whose file is gone after a deploy offers a reload, not a blank page', async ({ page }) => {
  // What a host answers for a removed file, whichever way it is configured, is
  // not a JavaScript module. Matches the dev server path and the built chunk.
  let gone = true
  await page.route(/\/EmbedPage[^/]*$/, async (route) => {
    if (gone) await route.fulfill({ status: 404, contentType: 'text/html', body: '<!doctype html>' })
    else await route.continue()
  })

  await page.goto('/embed/portable')
  await expect(page.getByRole('alert')).toContainText('This page could not be shown')

  gone = false
  await page.getByRole('button', { name: 'Reload' }).click()
  await expect(page.getByRole('heading', { name: 'Resume not found' })).toBeVisible()
})
