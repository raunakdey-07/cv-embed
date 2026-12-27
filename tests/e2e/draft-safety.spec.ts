import { readFile } from 'node:fs/promises'
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { encodeResumeForUrl } from '../../src/lib/utils'
import { createEmptyResume } from '../../src/types/resume'

const DRAFT_KEY = 'cvembed:draft'

function resumeNamed(name: string) {
  const resume = createEmptyResume()
  resume.basics.name = name
  return resume
}

const nameField = (page: Page) => page.locator('input[name="name"]')

const savedName = (page: Page) => page.evaluate((key) => {
  const raw = localStorage.getItem(key)
  return raw ? (JSON.parse(raw) as { basics: { name: string } }).basics.name : null
}, DRAFT_KEY)

async function openWithSavedCv(context: BrowserContext, name: string): Promise<Page> {
  const page = await context.newPage()
  await page.goto('/builder')
  await nameField(page).fill(name)
  await expect.poll(() => savedName(page)).toBe(name)
  return page
}

const linkTo = (name: string) => `/builder#data=${encodeResumeForUrl(resumeNamed(name))}`

test('closing a stale tab does not overwrite newer work from another tab', async ({ context }) => {
  const stale = await openWithSavedCv(context, 'This morning')
  const active = await context.newPage()
  await active.goto('/builder')
  await nameField(active).fill('This afternoon')
  await expect.poll(() => savedName(active)).toBe('This afternoon')

  await stale.goto('about:blank')

  expect(await savedName(active)).toBe('This afternoon')
})

test('an idle tab follows what another tab saves', async ({ context }) => {
  const idle = await openWithSavedCv(context, 'Before')
  const active = await context.newPage()
  await active.goto('/builder')
  await nameField(active).fill('After')

  await expect(nameField(idle)).toHaveValue('After')
})

test('edits made just before leaving are still saved', async ({ context }) => {
  const page = await openWithSavedCv(context, 'Saved')
  await nameField(page).fill('Typed and left at once')
  await page.goto('/example-host.html')
  expect(await savedName(page)).toBe('Typed and left at once')
})

test('a full storage is reported and a reload keeps the latest edits', async ({ context }) => {
  const page = await openWithSavedCv(context, 'First version')
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function setItem(key: string, value: string) {
      if (this === localStorage) throw new DOMException('full', 'QuotaExceededError')
      original.call(this, key, value)
    }
  })
  await nameField(page).fill('An hour of work')
  await expect(page.locator('.save-indicator')).toContainText('Saved in this tab only')
  const download = page.waitForEvent('download')
  await page.getByRole('alert').getByRole('button', { name: 'Download backup' }).click()
  expect((await download).suggestedFilename()).toBe('An hour of work.json')

  await page.reload()
  await expect(nameField(page)).toHaveValue('An hour of work')
})

test.describe('opening a shared link', () => {
  test('leaves the saved CV alone until the person chooses', async ({ context }) => {
    const page = await openWithSavedCv(context, 'My own CV')
    await page.goto('about:blank')
    await page.goto(linkTo('Someone else'))

    await expect(nameField(page)).toHaveValue('Someone else')
    await expect(page.getByRole('region', { name: 'Choose which CV to keep' })).toBeVisible()
    // Longer than the autosave delay, so a write would have happened by now.
    await page.waitForTimeout(1500)
    expect(await savedName(page)).toBe('My own CV')

    await page.getByRole('button', { name: 'Keep my CV' }).click()
    await expect(nameField(page)).toHaveValue('My own CV')
    expect(await savedName(page)).toBe('My own CV')
  })

  test('can replace the saved CV, and that can be undone', async ({ context }) => {
    const page = await openWithSavedCv(context, 'My own CV')
    await page.goto('about:blank')
    await page.goto(linkTo('Someone else'))

    await page.getByRole('button', { name: 'Use this one' }).click()
    await expect.poll(() => savedName(page)).toBe('Someone else')

    await page.getByRole('button', { name: 'Bring my old CV back' }).click()
    await expect(nameField(page)).toHaveValue('My own CV')
    await expect.poll(() => savedName(page)).toBe('My own CV')
  })

  test('asks nothing when there is no saved CV to lose', async ({ page }) => {
    await page.goto(linkTo('Someone else'))
    await expect(nameField(page)).toHaveValue('Someone else')
    await expect(page.getByRole('region', { name: 'Choose which CV to keep' })).toHaveCount(0)
    await expect.poll(() => savedName(page)).toBe('Someone else')
  })
})

test('importing a file over a saved CV can be undone', async ({ context }) => {
  const page = await openWithSavedCv(context, 'My own CV')
  await page.locator('input[type="file"]').setInputFiles({
    name: 'resume.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(resumeNamed('Imported'))),
  })
  await expect(nameField(page)).toHaveValue('Imported')

  await page.getByRole('button', { name: 'Bring my old CV back' }).click()
  await expect(nameField(page)).toHaveValue('My own CV')
})

test('a replaced CV can be brought back after a reload, until it is let go', async ({ context }) => {
  const page = await openWithSavedCv(context, 'My own CV')
  await page.goto('about:blank')
  await page.goto(linkTo('Someone else'))
  await page.getByRole('button', { name: 'Use this one' }).click()
  await expect.poll(() => savedName(page)).toBe('Someone else')

  await page.reload()
  await page.getByRole('button', { name: 'Bring my old CV back' }).click()
  await expect(nameField(page)).toHaveValue('My own CV')
  await expect.poll(() => savedName(page)).toBe('My own CV')

  await page.reload()
  await expect(nameField(page)).toHaveValue('My own CV')
  await expect(page.getByRole('button', { name: 'Bring my old CV back' })).toHaveCount(0)
})

test('data that could not be read can be downloaded, exactly as it was', async ({ page }) => {
  const broken = '{"basics":{"name":"From another version"},"education":5}'
  await page.goto('/example-host.html')
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [DRAFT_KEY, broken])
  await page.goto('/builder')

  const download = page.waitForEvent('download')
  await page.getByRole('alert').getByRole('button', { name: 'Download the old data' }).click()
  expect(await readFile(await (await download).path(), 'utf8')).toBe(broken)
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.includes('unreadable')))).toEqual([])
})
