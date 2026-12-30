/**
 * The first things a new player does: make a character, build a copper mine on the
 * Map, and play a battle turn from the keyboard alone (in the battle playground).
 */
import type { Page } from '@playwright/test'
import { test, expect } from './helpers/fixtures'
import { endTurnAndWait, expectBattleDrawn, openPlayground, pickPlaygroundMap, playPlayground } from './helpers/battle'
import { openNewGame, openTab, pointsLeft, spendAllPoints } from './helpers/newGame'
import { expectAllPicturesLoaded } from './helpers/pictures'

test('character maker: name, look, spend the points, Start', async ({ page }) => {
  await openNewGame(page)
  await expectAllPicturesLoaded(page, 'the character maker')
  await page.getByTestId('character-name').fill('Smoke Tester')
  // The look: a woman, then the second skin tone, hair style and hair color. Each redraws the preview.
  await page.getByTestId('look-Gender-female').click()
  for (const row of ['Skin tone', 'Hair style', 'Hair color']) {
    // [data-testid^="..."] matches every button whose test id starts with that, like "look-Skin tone-tan".
    await page.locator(`[data-testid^="look-${row}-"]`).nth(1).click()
  }
  await expectAllPicturesLoaded(page, 'the character maker preview')
  // Start waits until all 8 points are spent.
  expect(await pointsLeft(page)).toBeGreaterThan(0)
  await expect(page.getByTestId('character-start')).toBeDisabled()
  await spendAllPoints(page)
  await expect(page.getByTestId('character-start')).toBeEnabled()
  await page.getByTestId('character-start').click()
  await expect(page.getByTestId('tab-Home')).toBeVisible()
})

test('map: build a copper mine in the open village', async ({ page }) => {
  await openNewGame(page)
  await page.getByTestId('character-name').fill('Smoke')
  await spendAllPoints(page)
  await page.getByTestId('character-start').click()
  await openTab(page, 'Map')
  await expectAllPicturesLoaded(page, 'the map')
  // A new game has one village open, the one nearest the castle: the fourth spot, below it (see map/townUnlocks.ts).
  await expect(page.getByTestId('village-0')).toHaveAttribute('data-locked', 'true')
  await page.getByTestId('village-3').click()
  const mines = page.getByTestId('building-count-copperMine')
  await expect(mines).toHaveAttribute('data-count', '0')
  // A new game starts with enough coins for the first mine.
  await page.getByTestId('build-copperMine').click()
  await expect(mines).toHaveAttribute('data-count', '1')
})

/** Tries each direction (WASD first, then the arrow keys) until the gold arrow shows, since a wall or a unit may be in the way. */
const moveTheArrow = async (page: Page): Promise<void> => {
  const arrow = page.getByTestId('path-arrow')
  for (const key of ['d', 's', 'a', 'w', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
    await page.keyboard.press(key)
    if (await arrow.isVisible()) return
  }
  await expect(arrow, 'the gold arrow after pressing every direction').toBeVisible()
}

/** Moves the popup's cursor down until the Wait line is lit, then presses Enter. */
const pickWaitInThePopup = async (page: Page): Promise<void> => {
  const wait = page.getByTestId('action-wait')
  for (let press = 0; press < 8 && (await wait.getAttribute('data-highlighted')) !== 'true'; press++) {
    // Alternate the two "down" keys, so both get tried.
    await page.keyboard.press(press % 2 === 0 ? 's' : 'ArrowDown')
  }
  await expect(wait).toHaveAttribute('data-highlighted', 'true')
  await page.keyboard.press('Enter')
}

test('keyboard: Tab picks, arrows / WASD move, Enter walks, the popup picks Wait', async ({ page }) => {
  await openPlayground(page)
  await pickPlaygroundMap(page, 'quest')
  await page.getByTestId('playground-add-hero').click()
  await playPlayground(page)
  await expectBattleDrawn(page, 'the keyboard battle')

  // Tab picks the first adventurer (or troop) who can still move.
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-testid="battle-unit"].unit-selected')).toHaveCount(1)

  // A direction key moves the end of the gold arrow; Enter walks there and opens the action popup.
  await moveTheArrow(page)
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('action-popup')).toBeVisible()

  // Down (S or the down arrow) until Wait is lit, then Enter: that one's turn is over.
  await pickWaitInThePopup(page)
  await expect(page.getByTestId('action-popup')).toBeHidden()
  await expect(page.locator('[data-testid="battle-unit"].unit-done')).toHaveCount(1)

  // Tab again picks someone who hasn't moved yet.
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-testid="battle-unit"].unit-selected:not(.unit-done)')).toHaveCount(1)

  await endTurnAndWait(page, 'the keyboard battle')
  await expectBattleDrawn(page, 'the keyboard battle, turn 2')
})
