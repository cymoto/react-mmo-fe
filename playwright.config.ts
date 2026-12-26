/**
 * Playwright settings for the smoke tests in smoke/ (see smoke/README.md).
 *
 * Playwright opens real browsers (Chrome's engine, Chromium, and Firefox), clicks through
 * the game like a player would, and fails if a picture doesn't load or the page logs an error.
 * They only run when asked: `npm run smoke`. `npm test` (Vitest) never picks them up, because
 * their files end in `.smoke.ts`, not `.test.ts`.
 */
import { defineConfig, devices } from '@playwright/test'

/** The port the smoke tests' own dev server runs on (not Vite's usual 5173, so it doesn't clash with `npm run dev`). */
const PORT = 5199

export default defineConfig({
  testDir: './smoke',
  testMatch: '**/*.smoke.ts',
  // A battle's enemy turn plays its fight cards one after another, so give each test plenty of time.
  timeout: 180_000,
  expect: { timeout: 15_000 },
  // One test at a time: the dev server and the battle animations are heavy, and it keeps the output easy to read.
  workers: 1,
  fullyParallel: false,
  retries: 0,
  // "list" prints each test as it runs; "html" writes a report you can open with `npx playwright show-report`.
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'smoke-report' }]],
  outputDir: 'smoke-results',
  use: {
    baseURL: `http://localhost:${PORT}`,
    // A big window, so the whole battle board fits without scrolling.
    viewport: { width: 1600, height: 1000 },
    // When a test fails, keep a screenshot and a trace (a step-by-step recording) to look at.
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  // n asked for Chrome and Firefox. "Desktop Chrome" runs Chromium, the open-source Chrome.
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'], viewport: { width: 1600, height: 1000 } } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1600, height: 1000 } } },
  ],
  // Playwright starts the Vite dev server before the tests and stops it after. The dev server
  // (not the built game) is used because the fixed-seed hook (src/ui/shared/smokeSeed.ts) only works there.
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
})
