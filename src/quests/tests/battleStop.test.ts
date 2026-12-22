import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER, type Action } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { findUnit, livingUnits } from '../../battle/battleState'
import { playBattle } from '../../battle/tests/testBattlePlayer'
import { isBattleStop } from '../battleStop'
import { createNewGame, type GameState } from '../../core/gameState'
import { fillQuestBoard } from '../questBoard'
import { continueQuest, pickChoice, startQuest } from '../questRun'
import { makeTestEvent, makeTestLibrary } from '../story/tests/testStory'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { emptyNextFight } from '../story/context'

const strong = { strength: 9, intelligence: 1, agility: 4, wisdom: 2, faith: 1, toughness: 9 }
const mira = makeTestAdventurer({ id: 'a1', name: 'Mira', stats: strong })
const bram = makeTestAdventurer({ id: 'a2', name: 'Bram', stats: strong })
const ambush = makeTestEvent({
  id: 'ambush',
  choices: [{ label: 'Sneak', tags: ['sneaky'], chosen: ['You sneak.', { fight: 'headstart' }, { spawn: 'bone_hound' }] }],
})
const library = makeTestLibrary({ events: [ambush], villainTags: { 'the Bone Abbot': ['undead'] } })

function readyGame(adventurers = [mira, bram]): GameState {
  return fillQuestBoard({ ...createNewGame(0, 3), adventurers }, library)
}

/** Starts the first quest and takes the first choice at every stop until the battle. */
function toTheBattle(adventurers = [mira, bram]): GameState {
  const ready = readyGame(adventurers)
  let state = startQuest(ready, { type: 'startQuest', offer: ready.questOffers[0].id, party: adventurers.map((a) => a.id), player: LOCAL_PLAYER }, library)
  while (!state.activeQuest!.battle) {
    const quest = state.activeQuest!.id
    state = pickChoice(state, { type: 'pickChoice', quest, choice: 0, player: LOCAL_PLAYER })
    state = continueQuest(state, { type: 'continueQuest', quest, player: LOCAL_PLAYER }, library)
  }
  return state
}

function send(state: GameState, action: Record<string, unknown>): GameState {
  return applyAction(state, { quest: state.activeQuest!.id, player: LOCAL_PLAYER, ...action } as Action)
}

describe('isBattleStop', () => {
  it('makes the last stop of a quest the battle', () => {
    expect(isBattleStop(0, 3)).toBe(false)
    expect(isBattleStop(1, 3)).toBe(false)
    expect(isBattleStop(2, 3)).toBe(true)
  })
})

describe('the battle at the end of a quest', () => {
  it('starts at the last stop, against the villain, using what events said about the fight', () => {
    const quest = toTheBattle().activeQuest!
    expect(quest.stopsDone).toBe(quest.stops - 1)
    const battle = quest.battle!
    expect(battle.result).toBe('fighting')
    expect(findUnit(battle, 'boss')!.name).toBe('The Bone Abbot')
    // Every stop before the battle said "headstart" and spawned a bone hound.
    expect(battle.start).toContain('headstart')
    expect(battle.units.filter((unit) => unit.kind === 'bone_hound').length).toBeGreaterThan(0)
    // The notes are used up, so a later battle wouldn't get them again.
    expect(quest.nextFight).toEqual(emptyNextFight())
  })

  it('ignores story choices while the battle is on, and waits for it to end before going on', () => {
    const state = toTheBattle()
    const quest = state.activeQuest!.id
    expect(pickChoice(state, { type: 'pickChoice', quest, choice: 0, player: LOCAL_PLAYER })).toBe(state)
    expect(continueQuest(state, { type: 'continueQuest', quest, player: LOCAL_PLAYER }, library)).toBe(state)
  })

  it('moves an adventurer through applyAction', () => {
    const state = toTheBattle()
    const moved = send(state, { type: 'moveUnit', unit: 'a1', to: { x: 2, y: 1 } })
    expect(findUnit(moved.activeQuest!.battle!, 'a1')!.tile).toEqual({ x: 2, y: 1 })
    const back = send(moved, { type: 'cancelMove', unit: 'a1' })
    expect(findUnit(back.activeQuest!.battle!, 'a1')!.tile).toEqual({ x: 1, y: 1 })
  })

  it('does nothing for a command to another quest', () => {
    const state = toTheBattle()
    expect(send(state, { type: 'moveUnit', unit: 'a1', to: { x: 2, y: 1 }, quest: 'q99' })).toBe(state)
  })

  it('saves the moved-on dice seed after the rolls', () => {
    const state = toTheBattle()
    expect(playBattle(state).activeQuest!.seed).not.toBe(state.activeQuest!.seed)
  })

  it('after a win, writes down what happened and the party’s HP, then comes home with the reward', () => {
    const state = toTheBattle()
    const won = playBattle(state)
    const quest = won.activeQuest!
    expect(quest.battle!.result).toBe('won')
    expect(quest.outcome![0]).toBe('You beat the Bone Abbot!')
    for (const unit of quest.battle!.units.filter((u) => u.side === 'party')) expect(quest.hp[unit.id]).toBe(unit.hp)

    const home = send(won, { type: 'continueQuest' })
    expect(home.activeQuest).toBeNull()
    expect(home.questResult).toMatchObject({ cameHome: true, copper: quest.reward.copper })
  })

  it('after a loss, the party comes home with nothing', () => {
    const weak = makeTestAdventurer({ id: 'a1', name: 'Mira' })
    let state = toTheBattle([weak])
    for (let turn = 0; turn < 30 && state.activeQuest!.battle!.result === 'fighting'; turn++) {
      state = send(state, { type: 'endTurn' })
    }
    const quest = state.activeQuest!
    expect(quest.battle!.result).toBe('lost')
    expect(livingUnits(quest.battle!, 'party')).toHaveLength(0)
    expect(quest.outcome![0]).toBe('The party fell to the Bone Abbot.')
    expect(quest.hp.a1).toBe(0)

    const home = send(state, { type: 'continueQuest' })
    expect(home.questResult).toMatchObject({ cameHome: false, copper: 0 })
  })

  it('plays out the same way twice', () => {
    expect(playBattle(toTheBattle())).toEqual(playBattle(toTheBattle()))
  })
})
