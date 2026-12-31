/**
 * Vairess's real first quest, played start to end through applyAction (as the screens play it):
 * both ways into the grove (the thorn hedge and the front), then the foreman, and she joins once it's won.
 */
import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER, type Action } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { playOneAdventurer } from '../../battle/tests/testBattlePlayer'
import { findUnit } from '../../battle/battleState'
import { canUseTalent } from '../combat/talents/useFaeTalent'
import type { GameState } from '../../core/gameState'
import { findAdventurer } from '../../heroes/adventurers'
import { rosterSlotsUsed } from '../../heroes/inn'
import { bram, mira, rook } from '../../quests/tests/testQuest'
import { UNIQUE_QUESTS, uniqueQuestsOnOffer } from '../quests/questBook'
import { readyGame } from '../quests/tests/testUniqueQuest'
import { isRecruited } from '../uniqueHeroes'

const send = (state: GameState, action: Record<string, unknown>): GameState => applyAction(state, { ...action, player: LOCAL_PLAYER } as Action)

/**
 * Plays a battle like the simple test player, but Vairess plays it safe, as a player would with a
 * frail fairy who must not fall: on her go she raises her Fae trick or Sparkleshield when one is ready,
 * then waits where she is. The others fight.
 */
const playBattle = (state: GameState): GameState => {
  let current = state
  for (let guard = 0; guard < 400 && current.activeQuest?.battle?.result === 'fighting'; guard++) {
    current = herGoNext(current) ? playItSafe(current) : playOneAdventurer(current)
  }
  return current
}

/** True when the next to act is Vairess (and no parry is waiting to be answered). */
const herGoNext = (state: GameState): boolean => {
  const battle = state.activeQuest!.battle!
  const next = battle.units.find((unit) => unit.side === 'party' && unit.hp > 0 && !unit.acted)
  return !battle.parry && next?.id === 'vairess'
}

/** Her careful go: a protective talent if one is ready, then Wait. */
const playItSafe = (state: GameState): GameState => {
  const quest = state.activeQuest!
  const her = findUnit(quest.battle!, 'vairess')!
  const talent = (['faeTrick', 'sparkleshield'] as const).find((one) => canUseTalent(quest.battle!, her, one))
  const shielded = talent ? send(state, { type: 'useFaeTalent', quest: quest.id, unit: her.id, talent }) : state
  const stillHerGo = shielded.activeQuest?.battle?.result === 'fighting' && !findUnit(shielded.activeQuest.battle, 'vairess')!.acted
  return stillHerGo ? send(shielded, { type: 'waitUnit', quest: quest.id, unit: her.id }) : shielded
}

/** Goes on from the scene she's at (with a choice at a scene with choices), or plays out the battle and presses Continue. */
const step = (state: GameState, choice?: number): GameState => {
  const quest = state.activeQuest!
  if (quest.battle) return send(playBattle(state), { type: 'continueQuest', quest: quest.id })
  return send(state, { type: 'advanceUniqueQuest', quest: quest.id, choice })
}

/** Starts her quest with two of the test heroes and takes the given choices (undefined = a scene with no choices or a battle). */
const playWith = (choices: (number | undefined)[]): GameState => {
  let state = send({ ...readyGame(), adventurers: [mira, bram, rook] }, { type: 'startUniqueQuest', quest: 'vairess-1', party: [mira.id, bram.id] })
  for (const choice of choices) state = step(state, choice)
  return state
}

describe('Vairess’s first quest', () => {
  it('is on the board from the start', () => {
    expect(uniqueQuestsOnOffer(readyGame())).toContainEqual(UNIQUE_QUESTS['vairess-1'])
  })

  it('goes through the thorn hedge (it costs HP) to the foreman, and she joins for free', () => {
    // "We're here to stop them." -> the plan -> the thorn hedge -> push through -> the fight -> the foreman -> his fight -> the end.
    const state = playWith([1, 1, 0, undefined, undefined, undefined, undefined])
    expect(state.activeQuest).toBeNull()
    expect(state.questResult!.recruitedHero).toBe('Vairess')
    expect(isRecruited(state, 'vairess')).toBe(true)
    expect(findAdventurer(state.adventurers, 'vairess')!.uniqueHeroId).toBe('vairess')
    expect(rosterSlotsUsed(state)).toBe(2)
  })

  it('can go in by the front instead', () => {
    // "Who are you?" -> who -> the plan -> the cart track -> the fight -> the foreman -> his fight -> the end.
    const state = playWith([0, undefined, 0, undefined, undefined, undefined, undefined])
    expect(state.activeQuest).toBeNull()
    expect(isRecruited(state, 'vairess')).toBe(true)
  })
})
