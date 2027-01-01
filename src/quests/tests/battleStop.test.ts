import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER, type Action } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { findUnit, livingUnits } from '../../battle/battleState'
import { playBattle } from '../../battle/tests/testBattlePlayer'
import { makeTestBattle } from '../../battle/tests/testBattle'
import { makeTestUnit } from '../../battle/tests/testUnit'
import { battleOutcome, hpAfterBattle, isBattleStop } from '../battleStop'
import type { GameState } from '../../core/gameState'
import { continueQuest, pickChoice } from '../questRun'
import { makeTestEvent, makeTestLibrary } from '../story/tests/testStory'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { emptyNextFight } from '../story/context'
import { bram, continueOn, gameWith, mira, pickAt, startWith, youWith } from './testQuest'

const ambush = makeTestEvent({
  id: 'ambush',
  choices: [{ label: 'Sneak', tags: ['sneaky'], chosen: ['You sneak.', { fight: 'headstart' }, { spawn: 'bone_hound' }] }],
})
const library = makeTestLibrary({ events: [ambush], villainTags: { 'the Bone Abbot': ['undead'] } })

/** Starts the first quest and takes the first choice at every stop until the battle. */
const toTheBattle = (adventurers = [mira, bram]): GameState => {
  let state = startWith(gameWith(adventurers, library), adventurers.map((a) => a.id), library)
  while (!state.activeQuest!.battle) state = continueOn(pickAt(state, 0), library)
  return state
}

/** Sends a battle command (or "Continue") for the quest under way through applyAction. */
const send = (state: GameState, action: Record<string, unknown>): GameState => {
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

  it("fights the enemies at the quest's challenge rating", () => {
    const atCr = (challengeRating: number) => {
      const state = gameWith([mira, bram], library)
      const offers = state.questOffers.map((offer, index) => (index === 0 ? { ...offer, challengeRating } : offer))
      let quest = startWith({ ...state, questOffers: offers }, ['a1', 'a2'], library)
      while (!quest.activeQuest!.battle) quest = continueOn(pickAt(quest, 0), library)
      return findUnit(quest.activeQuest!.battle!, 'boss')!.maxHp
    }
    expect(atCr(3)).toBeGreaterThan(atCr(1))
  })

  it('ignores story choices while the battle is on, and waits for it to end before going on', () => {
    const state = toTheBattle()
    const quest = state.activeQuest!.id
    expect(pickChoice(state, { type: 'pickChoice', quest, choice: 0, player: LOCAL_PLAYER })).toBe(state)
    expect(continueQuest(state, { type: 'continueQuest', quest, player: LOCAL_PLAYER }, library)).toBe(state)
  })

  it('moves an adventurer through applyAction', () => {
    const state = toTheBattle()
    const start = findUnit(state.activeQuest!.battle!, 'a1')!.tile
    const oneRight = { x: start.x + 1, y: start.y }
    const moved = send(state, { type: 'moveUnit', unit: 'a1', to: oneRight })
    expect(findUnit(moved.activeQuest!.battle!, 'a1')!.tile).toEqual(oneRight)
    const back = send(moved, { type: 'cancelMove', unit: 'a1' })
    expect(findUnit(back.activeQuest!.battle!, 'a1')!.tile).toEqual(start)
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
})

describe('items in the quest’s battle', () => {
  it('each hero brings the items they carry, and one used is gone from their own bag at once; the rest stay with them', () => {
    const carrying = { ...mira, items: { potion: 3 } }
    const state = toTheBattle([carrying, bram])
    expect(findUnit(state.activeQuest!.battle!, 'a1')!.items).toEqual({ potion: 3 })
    // Mira is hurt, and drinks a potion.
    const battle = state.activeQuest!.battle!
    const hurt = { ...state, activeQuest: { ...state.activeQuest!, battle: { ...battle, units: battle.units.map((unit) => (unit.id === 'a1' ? { ...unit, hp: 1 } : unit)) } } }
    const after = send(hurt, { type: 'useItem', unit: 'a1', item: 'potion', target: 'a1' })
    expect(findUnit(after.activeQuest!.battle!, 'a1')).toMatchObject({ hp: 6, items: { potion: 2 } })
    expect(after.adventurers.find((hero) => hero.id === 'a1')!.items).toEqual({ potion: 2 })
    expect(after.adventurers.find((hero) => hero.id === 'a2')!.items).toEqual({})
  })
})

describe('casting a spell through applyAction', () => {
  /** The quest's battle swapped for a small one: Mira knows Firebolt and Fireball, and a skeleton stands in range. */
  const withMageBattle = (): GameState => {
    const state = toTheBattle()
    const mage = makeTestUnit({ id: 'a1', name: 'Mira', spells: ['firebolt', 'fireball'], mp: 10, maxMp: 10, spellPower: 3 })
    const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', tile: { x: 2, y: 0 }, hp: 30, maxHp: 30 })
    const battle = makeTestBattle([mage, makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 0, y: 3 } }), skeleton])
    return { ...state, activeQuest: { ...state.activeQuest!, battle } }
  }

  it('hands the casting game’s attempt to the rules (a wrong letter fizzles the spell)', () => {
    const attempt = { typingSeconds: 2, timerMiss: 0, mistyped: true }
    const after = send(withMageBattle(), { type: 'castSpell', unit: 'a1', spell: 'firebolt', target: 'e1', attempt }).activeQuest!.battle!
    expect(findUnit(after, 'e1')!.hp).toBe(30)
    expect(after.log).toContain('Mira’s Firebolt fizzles. No MP or crystals are used.')
    const aimed = send(withMageBattle(), { type: 'castSpellAt', unit: 'a1', spell: 'fireball', at: { x: 2, y: 0 }, attempt }).activeQuest!.battle!
    expect(findUnit(aimed, 'e1')!.hp).toBe(30)
    expect(aimed.log).toContain('Mira’s Fireball fizzles. No MP or crystals are used.')
  })

  it('casts as before when no attempt is sent', () => {
    const after = send(withMageBattle(), { type: 'castSpell', unit: 'a1', spell: 'firebolt', target: 'e1' }).activeQuest!.battle!
    expect(findUnit(after, 'e1')!.hp).toBeLessThan(30)
  })
})

describe('a ranged attack through applyAction', () => {
  /** The quest's battle swapped for a small one: Mira holds a bow with arrows to spare, and a skeleton stands 2 steps away. */
  const withArcherBattle = (): GameState => {
    const state = toTheBattle()
    const archer = makeTestUnit({ id: 'a1', name: 'Mira', attackRange: 2, ammo: { kind: 'arrows', perAttack: 1 } })
    const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', tile: { x: 2, y: 0 }, hp: 30, maxHp: 30 })
    const supplies = { gunpowder: 0, arrows: 5, reverence: 0, crystals: 0, food: 0, medicine: 0 }
    const battle = makeTestBattle([archer, makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 0, y: 3 } }), skeleton], { supplies })
    return { ...state, activeQuest: { ...state.activeQuest!, battle } }
  }

  it('hands the aiming game’s shot to the rules (off the target, it misses but uses the arrow)', () => {
    const after = send(withArcherBattle(), { type: 'attackUnit', unit: 'a1', target: 'e1', aim: { offCentre: 2 } }).activeQuest!.battle!
    expect(findUnit(after, 'e1')!.hp).toBe(30)
    expect(after.supplies.arrows).toBe(4)
    expect(after.log).toContain('Mira’s shot misses Skeleton.')
  })

  it('shoots as before when no aim is sent', () => {
    const after = send(withArcherBattle(), { type: 'attackUnit', unit: 'a1', target: 'e1' }).activeQuest!.battle!
    expect(findUnit(after, 'e1')!.hp).toBeLessThan(30)
  })

  it('hands the strike game’s stop to the rules: the green hits harder than the red', () => {
    const state = toTheBattle()
    const swordsman = makeTestUnit({ id: 'a1', name: 'Mira', attack: 8 })
    const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', tile: { x: 1, y: 0 }, hp: 30, maxHp: 30 })
    const battle = makeTestBattle([swordsman, makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 0, y: 3 } }), skeleton])
    const fighting = { ...state, activeQuest: { ...state.activeQuest!, battle } }
    const hpAfter = (position: number) => findUnit(send(fighting, { type: 'attackUnit', unit: 'a1', target: 'e1', strike: { position } }).activeQuest!.battle!, 'e1')!.hp
    expect(hpAfter(0)).toBeLessThan(hpAfter(1))
  })
})

describe('battleOutcome', () => {
  it('cheers a win and names who fell', () => {
    const battle = toTheBattle().activeQuest!.battle!
    const units = battle.units.map((unit) => (unit.id === 'a2' ? { ...unit, hp: 0 } : unit))
    expect(battleOutcome({ ...battle, result: 'won', units }, 'the Bone Abbot')).toEqual(['You beat the Bone Abbot!', 'Bram fell in the battle.'])
  })

  it('gives one line for a loss', () => {
    const battle = toTheBattle().activeQuest!.battle!
    const units = battle.units.map((unit) => (unit.side === 'party' ? { ...unit, hp: 0 } : unit))
    expect(battleOutcome({ ...battle, result: 'lost', units }, 'the Bone Abbot')).toEqual(['The party fell to the Bone Abbot.'])
  })

  it('says you gave up for a battle lost with the party still standing (see battle/turns/giveUp.ts)', () => {
    const battle = toTheBattle().activeQuest!.battle!
    expect(battleOutcome({ ...battle, result: 'lost' }, 'the Bone Abbot')).toEqual(['You gave up against the Bone Abbot.'])
  })

  it('says the quest has failed when a hero who must survive fell', () => {
    const battle = toTheBattle().activeQuest!.battle!
    const units = battle.units.map((unit) => (unit.id === 'a1' ? { ...unit, hp: 0, mustSurvive: true } : unit))
    expect(battleOutcome({ ...battle, result: 'lost', units }, 'the Bone Abbot')).toEqual(['Mira has fallen. The quest has failed.'])
  })
})

describe('your own character in the quest’s battle', () => {
  /** Starts a quest with Rook as your character and Mira picked, and plays on to the battle. */
  const toTheBattleWithYou = (): GameState => {
    let state = startWith(youWith([mira], library), ['a1'], library)
    while (!state.activeQuest!.battle) state = continueOn(pickAt(state, 0), library)
    return state
  }

  it('must survive the battle; the others needn’t', () => {
    const battle = toTheBattleWithYou().activeQuest!.battle!
    expect(findUnit(battle, 'a3')!.mustSurvive).toBe(true)
    expect(findUnit(battle, 'a1')!.mustSurvive).toBeUndefined()
  })

  it('nobody must survive a battle when you have no character', () => {
    expect(toTheBattle().activeQuest!.battle!.units.some((unit) => unit.mustSurvive)).toBe(false)
  })
})

describe('hpAfterBattle', () => {
  it('copies each party unit’s HP into the quest’s HP list, and leaves the rest alone', () => {
    const battle = toTheBattle().activeQuest!.battle!
    const units = battle.units.map((unit) => (unit.id === 'a1' ? { ...unit, hp: 4 } : unit))
    const hp = hpAfterBattle({ a1: 30, a2: 20, a9: 7 }, { ...battle, units })
    expect(hp.a1).toBe(4)
    expect(hp.a2).toBe(units.find((unit) => unit.id === 'a2')!.hp)
    expect(hp.a9).toBe(7)
    expect(Object.keys(hp)).not.toContain('boss')
  })
})
