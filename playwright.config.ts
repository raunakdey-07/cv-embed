import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.PW_PORT || '4174')
// CI tests the files that ship. Locally the dev server is quicker to start and
// needs no build; set E2E_TARGET=build after `npm run build` to match CI.
const testBuild = Boolean(process.env.CI) || process.env.E2E_TARGET === 'build'
const baseURL = `http://127.0.0.1:${port}`

// Cross-browser coverage for the behaviours that actually differ between
// rendering engines: layout and reflow, font metrics, focus handling, form
// editing, storage, and the iframe bridge. Purely visual or Chromium-specific
// flows stay on the primary projects.
const FIREFOX_SUITE = [
  'default-state.spec.ts',
  'draft-safety.spec.ts',
  'tech-stack-input.spec.ts',
  'accessibility-basics.spec.ts',
  'builder-qol.spec.ts',
  'forms.spec.ts',
  'layout.spec.ts',
  'order-sync.spec.ts',
  'summary-nav.spec.ts',
  'pane-transition.spec.ts',
  'embed-panel.spec.ts',
  'failure-screens.spec.ts',
  'embed-reliability.spec.ts',
  'sdk-contract.spec.ts',
  'pdf-lazy-load.spec.ts',
  'pdf-content.spec.ts',
  'cv-output.spec.ts',
]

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
    // Firefox runs the cross-cutting suite only. The mobile overflow regression
    // that broke CI was caused by web font metrics, which is exactly where
    // engines diverge, so layout and font behaviour need a second engine.
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
      testMatch: FIREFOX_SUITE,
    },
  ],
  webServer: {
    command: `npm run ${testBuild ? 'preview' : 'dev'} -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: `${baseURL}/builder`,
    reuseExistingServer: !testBuild,
    timeout: 120_000,
  },
})
