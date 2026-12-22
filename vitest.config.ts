import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    // The bridge protocol lives in sdk/ because the shipped SDK artifact and
    // the app both import it, so its tests live there too.
    include: ['src/**/*.test.ts', 'sdk/**/*.test.ts'],
    globals: true,
    coverage: {
      // Only the code unit tests are responsible for. React screens, the SDK
      // renderer and the PDF layout run in real browsers under Playwright, and
      // counting them here would report a number that means nothing.
      include: ['src/lib/**', 'src/schema/**', 'src/docx/**', 'sdk/protocol.ts'],
      reporter: ['text', 'json-summary'],
      thresholds: { statements: 85, branches: 80, functions: 80, lines: 85 },
    },
  },
})
