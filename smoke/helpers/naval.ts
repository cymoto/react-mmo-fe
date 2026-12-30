/**
 * Helpers for the sea battle: opening the naval playground, waiting for the
 * cannon shots to finish playing, and sailing a ship up to an enemy to board it.
 *
 * The sea board's tiles carry data-x / data-y (where they are), data-reachable
 * (the picked ship can sail there) and data-target (an enemy the order being aimed
 * can hit), so the tests can pick tiles by working out distances, like a player would.
 */
import type { Page } from '@playwright/test'
import { expect } from './fixtures'
import { expectAllPicturesLoaded } from './pictures'

/** How long the playback of one order or one enemy turn may take (cannonballs fly one after another). */
const PLAYBACK_MS = 60_000

/** How many turns to try sailing in before giving up on boarding. Both fleets start 20 tiles apart (columns 1 and 21 of the 23-wide sea). */
const TURNS_TO_BOARD = 12

/** A tile's place on the sea. */
interface SeaSpot {
  x: number
  y: number
}

/** From the land playground: Naval battle, the scenario (open sea unless told), then Play, and waits for the sea. */
export const openNavalBattle = async (page: Page, scenario: 'sea' | 'raid' = 'sea'): Promise<void> => {
  await page.getByTestId('playground-naval').click()
  await page.getByTestId(`naval-scenario-${scenario}`).click()
  await page.getByTestId('naval-play').click()
  await expect(page.getByTestId('naval-turn')).toBeVisible()
}

/** Checks the sea: every picture loaded, and no ship drawn as its plain stand-in box (its picture failed). */
export const expectSeaDrawn = async (page: Page, where: string): Promise<void> => {
  await expect(page.getByTestId('sea-ship').first()).toBeVisible()
  await expectAllPicturesLoaded(page, where)
  // NavalArt.tsx swaps a picture that fails to load for a box with this class, so any here means missing art.
  await expect(page.locator('.naval-fallback'), `${where}: ships drawn as stand-in boxes`).toHaveCount(0)
}

/** Waits until nothing is playing on the sea (data-busy="false"), so clicks work again. */
export const waitForSeaCalm = async (page: Page): Promise<void> => {
  await expect(page.getByTestId('naval-field')).toHaveAttribute('data-busy', 'false', { timeout: PLAYBACK_MS })
}

/** Presses End turn and waits for the enemy fleet's turn to play out. */
export const endSeaTurn = async (page: Page): Promise<void> => {
  const turn = Number(await page.getByTestId('naval-turn').getAttribute('data-turn'))
  await page.getByTestId('naval-end-turn').click()
  await expect(page.getByTestId('naval-turn')).toHaveAttribute('data-turn', String(turn + 1), { timeout: PLAYBACK_MS })
  await waitForSeaCalm(page)
}

/** True once the fight on a ship's deck (a boarding battle) is showing. */
const onDeck = async (page: Page): Promise<boolean> => {
  return page.getByTestId('naval-deck-fight').isVisible()
}

/**
 * Turn after turn, sails your first ship as close to the nearest enemy as it can and boards
 * it once it's alongside. Stops as soon as a fight on deck shows (yours, or the pirates
 * boarding you, which is a boarding battle too). Fails if no boarding happens in time.
 */
export const sailUpAndBoard = async (page: Page): Promise<void> => {
  for (let turn = 0; turn < TURNS_TO_BOARD; turn++) {
    if (await onDeck(page)) return
    await sailFirstShipTowardEnemy(page)
    if (await tryToBoard(page)) return
    if (await onDeck(page)) return
    await endSeaTurn(page)
  }
  await expect(page.getByTestId('naval-deck-fight'), `a boarding within ${TURNS_TO_BOARD} turns`).toBeVisible()
}

/** Picks your first ship and sails it to the tile it can reach that's nearest an enemy ship. */
const sailFirstShipTowardEnemy = async (page: Page): Promise<void> => {
  const myShip = shipTiles(page, 'player').first()
  if ((await myShip.count()) === 0) return
  await myShip.click()
  const reachable = await spotsOf(page, '[data-testid="sea-tile"][data-reachable="true"]')
  const enemies = await spotsOf(page, '[data-testid="sea-tile"]:has([data-testid="sea-ship"][data-side="enemy"])')
  const best = nearestTo(reachable, enemies)
  if (!best) return
  // Moving onto the tile draws the gold arrow there; clicking its end sails, and the action popup
  // (Port cannons, Starboard cannons, Rifles, Board, Wait) opens beside the ship.
  await seaTile(page, best).click()
  await waitForSeaCalm(page)
}

/** Presses Board in the action popup if it's open and can be pressed (and picks the first target if it asks). True once the fight on deck shows. */
const tryToBoard = async (page: Page): Promise<boolean> => {
  const board = page.getByTestId('ship-order-board')
  if (!(await board.isVisible()) || !(await board.isEnabled())) return false
  await board.click()
  // With more than one ship alongside, the targets light up and one has to be clicked.
  const target = page.locator('[data-testid="sea-tile"][data-target="true"]').first()
  if (await target.isVisible()) await target.click()
  await expect(page.getByTestId('naval-deck-fight')).toBeVisible({ timeout: PLAYBACK_MS })
  return true
}

/** The sea tiles holding a ship of that side. */
const shipTiles = (page: Page, side: 'player' | 'enemy') => {
  return page.locator(`[data-testid="sea-tile"]:has([data-testid="sea-ship"][data-side="${side}"])`)
}

/** The sea tile at that spot. */
const seaTile = (page: Page, spot: SeaSpot) => {
  return page.locator(`[data-testid="sea-tile"][data-x="${spot.x}"][data-y="${spot.y}"]`)
}

/** Where every tile matching the CSS selector is. */
const spotsOf = async (page: Page, selector: string): Promise<SeaSpot[]> => {
  return page.locator(selector).evaluateAll((tiles) => tiles.map((tile) => ({ x: Number(tile.getAttribute('data-x')), y: Number(tile.getAttribute('data-y')) })))
}

/** The spot among `from` with the shortest walk (steps along the grid) to any of `to`, or undefined if either list is empty. */
export const nearestTo = (from: SeaSpot[], to: SeaSpot[]): SeaSpot | undefined => {
  const distance = (spot: SeaSpot) => Math.min(...to.map((other) => Math.abs(spot.x - other.x) + Math.abs(spot.y - other.y)))
  if (to.length === 0) return undefined
  return [...from].sort((a, b) => distance(a) - distance(b))[0]
}
