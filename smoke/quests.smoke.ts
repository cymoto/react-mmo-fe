/**
 * A few quests, each from a new game with its own fixed seed, played through their
 * story events (always picking the first choice) to the battle at the end. There the
 * board is checked like the playground's battles, and one turn is played.
 *
 * The seed decides the quests on the board, the dice for every check and the battle's
 * terrain and enemies, so each seed plays the same quest every run. If a quest fails
 * before its battle (your hero falls at an event), the next quest on the board is tried.
 */
import type { Page } from '@playwright/test'
import { test, expect } from './helpers/fixtures'
import { endTurnAndWait, expectBattleDrawn } from './helpers/battle'
import { openTab, startPlaying } from './helpers/newGame'
import { expectAllPicturesLoaded } from './helpers/pictures'

/** The seeds to play. Each rolls a different game, so different quests, villains and maps. */
const QUEST_SEEDS = [101, 202, 303]

/** The most quests to try per seed before giving up on reaching a battle. */
const MOST_QUESTS = 4

/** The most clicks (choices, Continue, Start, OK) to spend getting to a battle. */
const MOST_STEPS = 80

/**
 * Clicks through the quest board and the quest's stops until its battle shows:
 * Start a quest, pick the first choice at each event, Continue, and if the quest
 * ended early, OK and the next quest. Each event's picture is checked on the way.
 */
const playToTheBattle = async (page: Page, seed: number): Promise<void> => {
  let questsStarted = 0
  for (let step = 0; step < MOST_STEPS; step++) {
    const next = await nextQuestStep(page)
    if (next === 'battle') return
    if (next === 'choice') {
      await expectAllPicturesLoaded(page, `seed ${seed}'s quest event`)
      await page.getByTestId('quest-choice').first().click()
    } else if (next === 'continue') {
      await page.getByTestId('quest-continue').click()
    } else if (next === 'result') {
      await page.getByTestId('quest-result-ok').click()
    } else {
      expect(questsStarted, `seed ${seed}: quests that ended before their battle`).toBeLessThan(MOST_QUESTS)
      await page.getByTestId('quest-start').first().click()
      questsStarted++
    }
  }
  throw new Error(`seed ${seed}: no quest battle after ${MOST_STEPS} clicks`)
}

/** What the quest screen is showing now, waiting until it shows one of them. The battle comes first, then an event's choices. */
const nextQuestStep = async (page: Page): Promise<'battle' | 'choice' | 'continue' | 'result' | 'start'> => {
  const battle = page.getByTestId('quest-battle')
  const choice = page.getByTestId('quest-choice')
  const goOn = page.getByTestId('quest-continue')
  const result = page.getByTestId('quest-result-ok')
  const start = page.getByTestId('quest-start')
  // .or() matches any of them; .first() because a few can show at once (say, OK and Start).
  await expect(battle.or(choice).or(goOn).or(result).or(start).first()).toBeVisible()
  if (await battle.isVisible()) return 'battle'
  if (await choice.first().isVisible()) return 'choice'
  if (await goOn.isVisible()) return 'continue'
  if (await result.isVisible()) return 'result'
  return 'start'
}

for (const seed of QUEST_SEEDS) {
  test(`quest from seed ${seed}: through its events to its battle`, async ({ page }) => {
    await startPlaying(page, seed)
    await openTab(page, 'Quests')
    await playToTheBattle(page, seed)
    await expect(page.locator('[data-testid="battle"][data-owner="quest"]')).toBeVisible()
    await expectBattleDrawn(page, `seed ${seed}'s quest battle, turn 1`)
    await endTurnAndWait(page, `seed ${seed}'s quest battle`)
    await expectBattleDrawn(page, `seed ${seed}'s quest battle, turn 2`)
  })
}
