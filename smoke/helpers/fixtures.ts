/**
 * The `test` every smoke test uses. It's Playwright's own `test` with one extra:
 * a watcher that listens to the page the whole time and fails the test at the end
 * if anything went wrong that a player would notice:
 *
 * - an error logged in the browser's console, or a crash in the page's code;
 * - a picture (an <img> or a CSS background) whose file didn't come back as a picture
 *   (a missing file, or the dev server sending a web page in its place).
 *
 * It also answers the online-save Worker's /api/ addresses with "signed out", so the
 * tests never need the Worker or the internet.
 *
 * A "fixture" is Playwright's word for something set up before a test and cleaned up
 * after. `auto: true` means every test gets this one without asking for it.
 */
import { test as base, expect, type Page, type Response } from '@playwright/test'

/** What the watcher saw go wrong, one line each. */
export interface PageProblems {
  lines: string[]
}

/** The online save asks the Worker who's signed in (/api/me). Answer "nobody, and sign-in is off", like when running locally. */
const answerApiAsSignedOut = async (page: Page): Promise<void> => {
  await page.route('**/api/**', (route) => route.fulfill({ json: { signInOn: false, email: null } }))
}

/** Notes every console error and every crash (an error nothing caught) in the page. */
const watchConsole = (page: Page, problems: PageProblems): void => {
  page.on('console', (message) => {
    if (message.type() === 'error') problems.lines.push(`console error: ${message.text()}`)
  })
  page.on('pageerror', (error) => problems.lines.push(`page crashed: ${error.message}`))
}

/** Notes every picture that failed to load, or came back as something that isn't a picture. */
const watchPictures = (page: Page, problems: PageProblems): void => {
  page.on('response', (response) => {
    const problem = pictureProblem(response)
    if (problem) problems.lines.push(problem)
  })
  page.on('requestfailed', (request) => {
    // "Aborted" just means the page stopped wanting it (a unit moved and its picture changed), which is fine.
    const error = request.failure()?.errorText ?? ''
    if (request.resourceType() === 'image' && !/abort/i.test(error)) problems.lines.push(`picture failed to load: ${request.url()} (${error})`)
  })
}

/** What's wrong with a picture's answer from the server, or null when it's fine (or isn't a picture). */
const pictureProblem = (response: Response): string | null => {
  if (response.request().resourceType() !== 'image') return null
  const url = response.url()
  if (url.startsWith('data:')) return null
  // 304 means "you already have it": the browser uses the copy it kept.
  if (response.status() === 304) return null
  if (!response.ok()) return `picture ${url} answered ${response.status()}`
  const type = response.headers()['content-type'] ?? ''
  return type.startsWith('image/') ? null : `picture ${url} came back as "${type}", not a picture`
}

export const test = base.extend<{ problems: PageProblems }>({
  problems: [
    async ({ page }, use) => {
      const problems: PageProblems = { lines: [] }
      await answerApiAsSignedOut(page)
      watchConsole(page, problems)
      watchPictures(page, problems)
      // Everything before `use` runs before the test, everything after it runs after.
      await use(problems)
      expect(problems.lines, 'Problems the page had during the test').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
