/**
 * Starting a game for a smoke test: open the page with a fixed seed, and make a
 * character on the character maker so the tabs show.
 *
 * Each Playwright test gets a fresh browser profile with an empty localStorage, so
 * the page always starts a brand-new game. `/?seed=N` makes the dice roll the same
 * game every time (village names, quests, terrain, enemy moves); see src/ui/shared/smokeSeed.ts.
 *
 * `page.getByTestId('x')` finds the element with data-testid="x" (those are added to the
 * game's screens just for these tests; players never see them).
 */
import type { Page } from '@playwright/test'
import { expect } from './fixtures'

/** The seed most tests use. Any whole number works; a different one rolls a different game. */
export const DEFAULT_SEED = 12345

/** Opens the game as a brand-new game rolled from `seed`. */
export const openNewGame = async (page: Page, seed: number = DEFAULT_SEED): Promise<void> => {
  await page.goto(`/?seed=${seed}`)
  await expect(page.getByTestId('character-maker')).toBeVisible()
}

/** The six stats, by their names in src/heroes/stats.ts (STAT_NAMES). */
const STATS = ['strength', 'intelligence', 'agility', 'wisdom', 'faith', 'toughness'] as const

/**
 * Fills in the character maker the quick way: a name, the default look, and every point
 * spent (one at a time round the stats), then Start. The tabs show once it's done.
 */
export const makeCharacter = async (page: Page, name = 'Smoke'): Promise<void> => {
  await page.getByTestId('character-name').fill(name)
  await spendAllPoints(page)
  await page.getByTestId('character-start').click()
  await expect(page.getByTestId('character-maker')).toBeHidden()
  await expect(page.getByTestId('tab-Home')).toBeVisible()
}

/** Presses the stats' + buttons, round and round, until no points are left. */
export const spendAllPoints = async (page: Page): Promise<void> => {
  // A safety limit, so a bug can't make this loop forever.
  for (let press = 0; press < 50 && (await pointsLeft(page)) > 0; press++) {
    await page.getByTestId(`raise-${STATS[press % STATS.length]}`).click()
  }
  expect(await pointsLeft(page), 'points left after spending them all').toBe(0)
}

/** The character maker's "Points left" number. */
export const pointsLeft = async (page: Page): Promise<number> => {
  return Number(await page.getByTestId('points-left').textContent())
}

/** Clicks a tab along the top, like "Map", "Quests" or "Info". */
export const openTab = async (page: Page, name: string): Promise<void> => {
  await page.getByTestId(`tab-${name}`).click()
}

/** A new game rolled from `seed`, with a character made, ready to play. */
export const startPlaying = async (page: Page, seed: number = DEFAULT_SEED): Promise<void> => {
  await openNewGame(page, seed)
  await makeCharacter(page)
}
