/**
 * Helpers for the grid battles: opening the Info tab's battle playground, picking a
 * map, pressing Play, and playing a turn while checking the pictures.
 *
 * A "locator" (what page.getByTestId gives) is Playwright's way of pointing at
 * elements. It doesn't look anything up until it's used, and `expect(locator)`
 * keeps retrying until the check passes or the time runs out, so the tests don't
 * need to sleep while React redraws.
 */
import type { Page } from '@playwright/test'
import { expect } from './fixtures'
import { openTab, startPlaying } from './newGame'
import { expectAllPicturesLoaded, expectEveryUnitDrawn } from './pictures'

/** The playground's three land maps (their ids in src/battle/setup/playground.ts). */
export type PlaygroundMap = 'ambush' | 'defense' | 'quest'

/** How long an enemy turn may take: every attack plays a fight card, one after another. */
const ENEMY_TURN_MS = 120_000

/** A new game with a character, then Info > Battle playground. */
export const openPlayground = async (page: Page, seed?: number): Promise<void> => {
  await startPlaying(page, seed)
  await openTab(page, 'Info')
  await page.getByTestId('info-page-Battle playground').click()
  await expect(page.getByTestId('playground-play')).toBeVisible()
}

/** Picks one of the land maps in the playground's setup form. */
export const pickPlaygroundMap = async (page: Page, map: PlaygroundMap): Promise<void> => {
  await page.getByTestId(`playground-map-${map}`).click()
}

/** Presses Play and waits for the battle board. */
export const playPlayground = async (page: Page): Promise<void> => {
  await page.getByTestId('playground-play').click()
  await expect(page.getByTestId('battle-board')).toBeVisible()
}

/** The turn number the battle's turn bar shows. */
export const battleTurn = async (page: Page): Promise<number> => {
  return Number(await page.getByTestId('battle-turn').getAttribute('data-turn'))
}

/** Checks everything drawn on the battle screen: every unit has a sprite, and every picture loaded. */
export const expectBattleDrawn = async (page: Page, where: string): Promise<void> => {
  await expect(page.getByTestId('battle-tile').first()).toBeVisible()
  await expectEveryUnitDrawn(page)
  await expectAllPicturesLoaded(page, where)
}

/**
 * Presses End turn and waits for the enemies to finish and the next turn to start.
 * The first fight card that shows on the way (an enemy attacking) gets its pictures
 * checked too: its background, the attacker and the one attacked.
 */
export const endTurnAndWait = async (page: Page, where: string): Promise<void> => {
  const turn = await battleTurn(page)
  await page.getByTestId('end-turn').click()
  await checkFirstFightCard(page, `${where}, an enemy's fight card`)
  await expect(page.getByTestId('battle-turn')).toHaveAttribute('data-turn', String(turn + 1), { timeout: ENEMY_TURN_MS })
  // The last enemies may still be walking (see usePlayback.ts) or playing their attacks' cards: wait for them to finish.
  await expect(page.locator('[data-testid="fight-card"], [data-testid="enemy-walking"]')).toHaveCount(0, { timeout: ENEMY_TURN_MS })
}

/** If a fight card shows in the next few seconds, checks its pictures. Nothing happens if none comes (no enemy reached anyone). */
const checkFirstFightCard = async (page: Page, where: string): Promise<void> => {
  const card = page.getByTestId('fight-card').first()
  const showed = await card.waitFor({ state: 'visible', timeout: 10_000 }).then(
    () => true,
    () => false,
  )
  if (showed) await expectAllPicturesLoaded(page, where)
}

/** The whole check for one playground map: Play, check the board, play a turn, check it again. */
export const playOneTurnOn = async (page: Page, where: string): Promise<void> => {
  await playPlayground(page)
  await expectBattleDrawn(page, `${where}, turn 1`)
  await endTurnAndWait(page, where)
  await expectBattleDrawn(page, `${where}, turn 2`)
}
