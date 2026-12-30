/**
 * Every kind of battle, set up in the Info tab's battle playground with a fixed seed:
 * start it, check every unit has a sprite and every picture loaded, play one turn
 * (End turn, so the enemies move and attack with their fight cards), and check again.
 *
 * The watcher in helpers/fixtures.ts also fails any test whose page logs an error
 * or asks for a picture that doesn't come back.
 */
import { test, expect } from './helpers/fixtures'
import { endTurnAndWait, expectBattleDrawn, openPlayground, pickPlaygroundMap, playOneTurnOn } from './helpers/battle'
import { endSeaTurn, expectSeaDrawn, openNavalBattle, sailUpAndBoard } from './helpers/naval'

test.describe('battle types', () => {
  test('convoy ambush: the carts in a ring and the troops round them', async ({ page }) => {
    await openPlayground(page)
    await pickPlaygroundMap(page, 'ambush')
    await playOneTurnOn(page, 'the convoy ambush')
    // The carts are "structures" on the board, drawn as still pictures.
    await expect(page.locator('[data-testid="battle-unit"][data-structure="cart"]').first()).toBeVisible()
  })

  test('village gate defense: the walls and the gate doors', async ({ page }) => {
    await openPlayground(page)
    await pickPlaygroundMap(page, 'defense')
    await playOneTurnOn(page, 'the village gate')
    await expect(page.locator('[data-testid="battle-unit"][data-structure]').first()).toBeAttached()
  })

  test('regular quest map: a made-up hero, troops, enemies and a boss', async ({ page }) => {
    await openPlayground(page)
    await pickPlaygroundMap(page, 'quest')
    // A hero draws the hero layers (body, hair, armor, weapon), and a boss its own big sprite.
    await page.getByTestId('playground-add-hero').click()
    await page.getByTestId('playground-boss').selectOption({ index: 1 })
    await playOneTurnOn(page, 'the regular quest map')
  })

  test('sea battle: the ships, the sea and the enemy fleet’s turn', async ({ page }) => {
    await openPlayground(page)
    await openNavalBattle(page)
    await expectSeaDrawn(page, 'the sea battle, turn 1')
    await endSeaTurn(page)
    await expectSeaDrawn(page, 'the sea battle, turn 2')
  })

  test('boarding battle: sail alongside, Board, and fight on the deck', async ({ page }) => {
    await openPlayground(page)
    await openNavalBattle(page)
    await sailUpAndBoard(page)
    // The fight on deck is the ordinary battle screen, on a ship's deck map.
    await expect(page.locator('[data-testid="battle"][data-owner="boarding"]')).toBeVisible()
    await expectBattleDrawn(page, 'the boarding battle, turn 1')
    await endTurnAndWait(page, 'the boarding battle')
    await expectBattleDrawn(page, 'the boarding battle, turn 2')
  })

  test('port raid: the beach wall, its wall cannons and the pirates’ turn', async ({ page }) => {
    await openPlayground(page)
    await openNavalBattle(page, 'raid')
    await expectSeaDrawn(page, 'the port raid, turn 1')
    await endSeaTurn(page)
    await expectSeaDrawn(page, 'the port raid, turn 2')
  })
})
