/**
 * Penelope's real first quest, played start to end through applyAction (as the screens play it):
 * the road fight, then each way into the Red Hand's hideout (the front gate; the back wall's
 * Agility check, passed and failed; the ransom bluff's Wisdom check, passed and failed), each
 * with its own last fight, and she joins once it's won.
 */
import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER, type Action } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { playBattle } from '../../battle/tests/testBattlePlayer'
import type { GameState } from '../../core/gameState'
import { findAdventurer } from '../../heroes/adventurers'
import { rosterSlotsUsed } from '../../heroes/inn'
import { bram, mira, rook } from '../../quests/tests/testQuest'
import { UNIQUE_QUESTS, uniqueQuestsOnOffer } from '../quests/questBook'
import { currentScene } from '../quests/questScenes'
import { readyGame } from '../quests/tests/testUniqueQuest'
import { isRecruited } from '../uniqueHeroes'

const send = (state: GameState, action: Record<string, unknown>): GameState => applyAction(state, { ...action, player: LOCAL_PLAYER } as Action)

/** Her quest started with two of the test heroes. */
const started = (): GameState => send({ ...readyGame(), adventurers: [mira, bram, rook] }, { type: 'startUniqueQuest', quest: 'penelope-1', party: [mira.id, bram.id] })

/** The scene the quest is at now. */
const sceneId = (state: GameState): string | undefined => state.activeQuest?.unique?.scene

/** One step on: a battle played out and Continue pressed, or the scene read, with this choice where it has choices. */
const step = (state: GameState, picks: Record<string, number>): GameState => {
  const quest = state.activeQuest!
  if (quest.battle) return send(playBattle(state), { type: 'continueQuest', quest: quest.id })
  const choice = currentScene(quest)?.kind === 'battle' ? undefined : picks[quest.unique!.scene]
  return send(state, { type: 'advanceUniqueQuest', quest: quest.id, choice })
}

/** Plays on, picking at each scene with choices as `picks` says, until the quest is over or reaches `stopAt`. */
const playUntil = (state: GameState, picks: Record<string, number>, stopAt?: string): GameState => {
  let current = state
  for (let guard = 0; guard < 30 && current.activeQuest && sceneId(current) !== stopAt; guard++) current = step(current, picks)
  return current
}

/**
 * At the hideout, picks the choice with the first dice seed (of 1 to 50) that sends the party
 * on to `wanted`, so a test can follow a passed or a failed check for sure.
 */
const pickTo = (atHideout: GameState, choice: number, wanted: string): GameState => {
  for (let seed = 1; seed <= 50; seed++) {
    const seeded = { ...atHideout, activeQuest: { ...atHideout.activeQuest!, seed } }
    const picked = send(seeded, { type: 'advanceUniqueQuest', quest: seeded.activeQuest!.id, choice })
    if (sceneId(picked) === wanted) return picked
  }
  throw new Error(`No seed from 1 to 50 led to "${wanted}".`)
}

/** At the hideout: the road fight won, and "We'll come with you." picked. */
const atHideout = (): GameState => playUntil(started(), { meet: 1 }, 'hideout')

/** Plays on from here to the end, then checks she joined for free. */
const expectSheJoins = (state: GameState) => {
  const done = playUntil(state, {})
  expect(done.activeQuest).toBeNull()
  expect(done.questResult!.recruitedHero).toBe('Penelope')
  expect(isRecruited(done, 'penelope')).toBe(true)
  expect(findAdventurer(done.adventurers, 'penelope')!.uniqueHeroId).toBe('penelope')
  return done
}

describe('Penelope’s first quest', () => {
  it('is on the board from the start', () => {
    expect(uniqueQuestsOnOffer(readyGame())).toContainEqual(UNIQUE_QUESTS['penelope-1'])
  })

  it('starts with the road fight, then meeting her, then (by "Who took him?") the hideout', () => {
    const atRoad = started()
    expect(sceneId(atRoad)).toBe('road')
    const atFight = playUntil(atRoad, {}, 'road-fight')
    expect(atFight.activeQuest!.battle).not.toBeNull()
    const atWhy = playUntil(atFight, { meet: 0 }, 'why')
    expect(sceneId(playUntil(atWhy, {}, 'hideout'))).toBe('hideout')
  })

  it('goes in by the front gate against the whole gang, and she joins for free', () => {
    const atFront = playUntil(atHideout(), { hideout: 0 }, 'chief-front')
    expect(atFront.activeQuest!.battle!.units.filter((unit) => unit.side === 'enemy')).toHaveLength(6)
    const done = expectSheJoins(atFront)
    expect(done.questResult!.copper).toBe(400)
    expect(rosterSlotsUsed(done)).toBe(2)
  })

  it('sneaks in by the back wall: passing the Agility check meets only the chief and two guards', () => {
    const sneaked = pickTo(atHideout(), 1, 'sneak')
    expect(sneaked.activeQuest!.unique!.notes[0]).toMatch(/^Agility check passed/)
    const atFight = playUntil(sneaked, {}, 'chief-sneak')
    expect(atFight.activeQuest!.battle!.units.filter((unit) => unit.side === 'enemy')).toHaveLength(3)
    expectSheJoins(atFight)
  })

  it('failing the Agility check costs HP and brings the whole gang, moving first', () => {
    const spotted = pickTo(atHideout(), 1, 'spotted')
    expect(spotted.activeQuest!.unique!.notes).toContain('Everyone loses 2 HP.')
    const atFight = playUntil(spotted, {}, 'chief-spotted')
    expect(atFight.activeQuest!.battle!.units.filter((unit) => unit.side === 'enemy')).toHaveLength(6)
    expectSheJoins(atFight)
  })

  it('talks its way in: passing the Wisdom check meets only the chief and two guards', () => {
    const talked = pickTo(atHideout(), 2, 'parley')
    expect(talked.activeQuest!.unique!.notes[0]).toMatch(/^Wisdom check passed/)
    const atFight = playUntil(talked, {}, 'chief-parley')
    expect(atFight.activeQuest!.battle!.units.filter((unit) => unit.side === 'enemy')).toHaveLength(3)
    expectSheJoins(atFight)
  })

  it('failing the Wisdom check brings the whole gang too', () => {
    const called = pickTo(atHideout(), 2, 'bluff-called')
    expect(called.activeQuest!.unique!.notes[0]).toMatch(/^Wisdom check failed/)
    expectSheJoins(playUntil(called, {}, 'chief-spotted'))
  })
})
