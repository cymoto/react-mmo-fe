/**
 * Noelani's real first quest, played start to end through applyAction (as the screens play it):
 * the board offers it, she goes along and joins once it's won.
 */
import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER, type Action } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { playBattle } from '../../battle/tests/testBattlePlayer'
import type { GameState } from '../../core/gameState'
import { findAdventurer } from '../../heroes/adventurers'
import { isRosterFull, rosterSlotsUsed } from '../../heroes/inn'
import { bram, mira, rook } from '../../quests/tests/testQuest'
import { UNIQUE_QUESTS, uniqueQuestsOnOffer } from '../quests/questBook'
import { readyGame } from '../quests/tests/testUniqueQuest'
import { isRecruited } from '../uniqueHeroes'

/** The quests on the board that are Noelani's (other unique heroes have their own). */
const noelanisOnOffer = (state: GameState) => uniqueQuestsOnOffer(state).filter((quest) => quest.heroId === 'noelani')

const send = (state: GameState, action: Record<string, unknown>): GameState => applyAction(state, { ...action, player: LOCAL_PLAYER } as Action)

/** Goes on from the scene she's at (with a choice at a scene with choices), or plays out the battle and presses Continue. */
const step = (state: GameState, choice?: number): GameState => {
  const quest = state.activeQuest!
  if (quest.battle) return send(playBattle(state), { type: 'continueQuest', quest: quest.id })
  return send(state, { type: 'advanceUniqueQuest', quest: quest.id, choice })
}

describe('Noelani’s first quest', () => {
  it('is on the board from the start', () => {
    expect(noelanisOnOffer(readyGame())).toEqual([UNIQUE_QUESTS['noelani-1']])
  })

  it('plays through to the end, and she joins for free, taking no roster slot', () => {
    const start = { ...readyGame(), adventurers: [mira, bram, rook] }
    let state = send(start, { type: 'startUniqueQuest', quest: 'noelani-1', party: [mira.id, bram.id] })
    expect(state.activeQuest!.unique!.scene).toBe('inn')
    // "Then let's ride." -> the plan -> storm the camp -> the fight -> Jack -> talk him down -> the end.
    for (const choice of [1, 0, undefined, 0, undefined, undefined]) state = step(state, choice)
    expect(state.activeQuest).toBeNull()
    expect(state.questResult!.recruitedHero).toBe('Noelani')
    expect(isRecruited(state, 'noelani')).toBe(true)
    expect(findAdventurer(state.adventurers, 'noelani')!.uniqueHeroId).toBe('noelani')
    expect(rosterSlotsUsed(state)).toBe(2)
    expect(isRosterFull(state)).toBe(false)
    expect(noelanisOnOffer(state)).toEqual([])
  })

  it('can’t dismiss her once she’s joined', () => {
    let state = send({ ...readyGame(), adventurers: [mira, bram, rook] }, { type: 'startUniqueQuest', quest: 'noelani-1', party: [mira.id, bram.id] })
    for (const choice of [1, 0, undefined, 0, undefined, undefined]) state = step(state, choice)
    expect(send(state, { type: 'dismissAdventurer', adventurer: 'noelani' })).toBe(state)
  })
})
