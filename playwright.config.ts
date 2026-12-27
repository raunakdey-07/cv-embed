import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.PW_PORT || '4174')
// CI tests the files that ship. Locally the dev server is quicker to start and
// needs no build; set E2E_TARGET=build after `npm run build` to match CI.
const testBuild = Boolean(process.env.CI) || process.env.E2E_TARGET === 'build'
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
  forbidOnly: Boolean(process.env.CI),
  expect: { timeout: 8_000 },
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 7'] },
    },
    // Everything runs in a second engine too. Fonts, storage and focus are where
    // browsers differ, and a list of files to run here would need upkeep.
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    // Safari's engine lays out text in its own way, and every browser on an
    // iPhone uses it. These are the files where that can show.
    {
      name: 'mobile-webkit',
      testMatch: ['page-preview.spec.ts', 'layout.spec.ts', 'forms.spec.ts'],
      use: { ...devices['iPhone 15'] },
    },
  ],
  webServer: {
    command: `npm run ${testBuild ? 'preview' : 'dev'} -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: `${baseURL}/builder`,
    reuseExistingServer: !testBuild,
    timeout: 120_000,
  },
})
