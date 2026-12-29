/**
 * Checks that every picture on the page really shows: the thing n asked the smoke
 * tests to catch ("sprites don't show up").
 *
 * The game draws pictures two ways:
 * - <img> tags (gear, the map, ships, event scenes, carts and gate doors);
 * - CSS background images (the grid's tiles, and every sprite sheet: a unit's
 *   body, armor, hair and weapon layers are divs whose background is the sheet).
 *
 * For <img>, the browser is asked to decode each one (decode() fails for a broken
 * picture). That works for the game's SVG pictures too, which have no fixed size, so
 * their naturalWidth can read 0 in Firefox even when they show fine.
 * For backgrounds, every url(...) in every element's style is collected, then each
 * address is fetched from the dev server: it must answer 200 with a picture. (A
 * missing file on the dev server comes back as the game's web page, not a 404, so
 * the type is what gives it away.)
 */
import type { Page } from '@playwright/test'
import { expect } from './fixtures'

/** Fails the test if any picture on the page is broken. `where` names the screen, for the failure message. */
export const expectAllPicturesLoaded = async (page: Page, where: string): Promise<void> => {
  const { broken, addresses } = await page.evaluate(findPictures)
  expect(broken, `Broken <img> pictures on ${where}`).toEqual([])
  const badFiles = await filesThatAreNotPictures(page, addresses)
  expect(badFiles, `Background pictures on ${where} that didn't load`).toEqual([])
}

/**
 * Fails the test if any unit on the battle board has nothing drawn for it, or is drawn
 * with no size. Every unit is a sprite (divs with sheet backgrounds) or a still picture.
 */
export const expectEveryUnitDrawn = async (page: Page): Promise<void> => {
  const units = page.getByTestId('battle-unit')
  const count = await units.count()
  expect(count, 'units on the board').toBeGreaterThan(0)
  for (let index = 0; index < count; index++) {
    const unit = units.nth(index)
    const picture = unit.locator('.sprite-layer, img, svg').first()
    await expect(picture, `unit ${index + 1} (${await unit.getAttribute('title')}) has a picture`).toBeAttached()
    const box = await picture.boundingBox()
    expect(box?.width ?? 0, `unit ${index + 1} (${await unit.getAttribute('title')}) has a size`).toBeGreaterThan(0)
  }
}

/** What findPictures hands back: the broken <img> addresses, and every picture address on the page. */
interface PicturesOnPage {
  broken: string[]
  addresses: string[]
}

/**
 * Runs inside the browser (page.evaluate sends this function there), so it can only use
 * what a web page has: document, getComputedStyle and so on, not Playwright or Node.
 */
const findPictures = async (): Promise<PicturesOnPage> => {
  const broken: string[] = []
  const addresses = new Set<string>()
  for (const img of Array.from(document.images)) {
    const src = img.currentSrc || img.src
    if (!src) continue
    addresses.add(src)
    try {
      await img.decode()
    } catch {
      // A picture that left the page while decoding (the screen moved on) isn't broken.
      if (img.isConnected) broken.push(src)
    }
  }
  // Every element, and its ::before and ::after (CSS can draw pictures there too).
  for (const element of Array.from(document.querySelectorAll('*'))) {
    for (const part of [null, '::before', '::after']) {
      const background = getComputedStyle(element, part).backgroundImage
      for (const match of background.matchAll(/url\(["']?([^"')]+)["']?\)/g)) addresses.add(match[1])
    }
  }
  return { broken, addresses: [...addresses].filter((address) => !address.startsWith('data:')) }
}

/** Fetches each address and lists the ones that didn't come back as a picture, with what came back. */
const filesThatAreNotPictures = async (page: Page, addresses: string[]): Promise<string[]> => {
  const bad: string[] = []
  for (const address of addresses) {
    const response = await page.request.get(address)
    const type = response.headers()['content-type'] ?? ''
    if (response.status() !== 200 || !type.startsWith('image/')) bad.push(`${address} (${response.status()}, ${type})`)
  }
  return bad
}
