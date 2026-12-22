import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../core/random'
import { emptyNextFight } from '../../quests/story/context'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { createBattle, enemyLineup } from '../setup'

const villainTags = { 'the Bone Abbot': ['undead', 'holy'], 'King Ossian the Hollow': ['troll'] }
const mira = makeTestAdventurer({ id: 'a1', name: 'Mira' })
const bram = makeTestAdventurer({ id: 'a2', name: 'Bram' })

function battleFor(overrides: Partial<Parameters<typeof createBattle>[0]> = {}) {
  return createBattle({
    party: [mira, bram],
    hp: { a1: 20, a2: 15 },
    statBonus: {},
    villain: 'the Bone Abbot',
    villainTags,
    nextFight: emptyNextFight(),
    dice: new SeededDice(4),
    ...overrides,
  })
}

describe('enemyLineup', () => {
  it('brings one more minion than there are adventurers, from the villain’s tags', () => {
    expect(enemyLineup(['undead'], 2, {})).toEqual(['skeleton', 'skeleton_archer', 'skeleton'])
    expect(enemyLineup(['troll'], 1, {})).toEqual(['club_troll', 'rock_troll'])
  })

  it('uses the villain’s most specific tag, so each villain brings their own enemy classes', () => {
    expect(enemyLineup(['undead', 'sea'], 1, {})).toEqual(['skeleton', 'skeleton_rifleman'])
    expect(enemyLineup(['undead', 'no-list'], 1, {})).toEqual(['skeleton', 'skeleton_archer'])
  })

  it('adds and takes away minions as quest events said', () => {
    expect(enemyLineup(['undead'], 2, { bone_hound: 2, skeleton: -1 })).toEqual(['skeleton_archer', 'skeleton', 'bone_hound', 'bone_hound'])
  })

  it('ignores enemy kinds it doesn’t know, and never goes below none', () => {
    expect(enemyLineup(['undead'], 1, { dragon: 3, skeleton: -5 })).toEqual(['skeleton_archer'])
  })
})

describe('createBattle', () => {
  it('puts the party on the left with their quest HP, and the villain and minions on the right', () => {
    const battle = battleFor()
    const party = battle.units.filter((unit) => unit.side === 'party')
    const enemies = battle.units.filter((unit) => unit.side === 'enemy')
    expect(party.map((unit) => [unit.id, unit.hp])).toEqual([
      ['a1', 20],
      ['a2', 15],
    ])
    expect(party.every((unit) => unit.tile.x <= 1)).toBe(true)
    expect(enemies.every((unit) => unit.tile.x >= 6)).toBe(true)
    expect(enemies.find((unit) => unit.kind === 'boss')?.name).toBe('The Bone Abbot')
    expect(enemies).toHaveLength(1 + 3)
    expect(battle).toMatchObject({ turn: 1, result: 'fighting', enemyPhasesDone: 0 })
  })

  it('leaves adventurers who fell earlier in the quest out of the fight', () => {
    const battle = battleFor({ hp: { a1: 20, a2: 0 } })
    expect(battle.units.filter((unit) => unit.side === 'party').map((unit) => unit.id)).toEqual(['a1'])
  })

  it('uses the boss HP change from quest events', () => {
    const plain = battleFor().units.find((unit) => unit.id === 'boss')!
    const weaker = battleFor({ nextFight: { ...emptyNextFight(), bossPercent: -50 } }).units.find((unit) => unit.id === 'boss')!
    expect(weaker.maxHp).toBe(Math.round(plain.maxHp / 2))
  })

  it('an ambush gives the enemies the first turn', () => {
    const battle = battleFor({ nextFight: { ...emptyNextFight(), start: ['ambush'] } })
    expect(battle.enemyPhasesDone).toBe(1)
    expect(battle.log[0]).toBe('Ambush! The enemies move first.')
  })

  it('the same dice give the same battle', () => {
    expect(battleFor()).toEqual(battleFor())
  })
})
