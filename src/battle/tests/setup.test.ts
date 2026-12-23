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
    expect(enemyLineup(['undead'], 1, { dragon: 3, skeleton: -5 })).toEqual([])
  })

  it('takes other minions (from the back) when there aren’t enough of the kind to take away, so fewer always means fewer', () => {
    expect(enemyLineup(['troll'], 2, { skeleton: -1 })).toEqual(['club_troll', 'rock_troll'])
    expect(enemyLineup(['undead'], 2, { skeleton_archer: -2 })).toEqual(['skeleton'])
  })

  it('adds new minions before taking any away, so a spawn and a remove of different kinds both count', () => {
    expect(enemyLineup(['troll'], 1, { skeleton: -1, bone_hound: 1 })).toEqual(['club_troll', 'rock_troll'])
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

  it('starts both sides across the middle rows of the grid', () => {
    const four = ['a1', 'a2', 'a3', 'a4'].map((id) => makeTestAdventurer({ id, name: id }))
    const battle = battleFor({ party: four, hp: { a1: 10, a2: 10, a3: 10, a4: 10 } })
    const middleRow = (battle.map.rows - 1) / 2
    const averageRow = (units: typeof battle.units) => units.reduce((sum, unit) => sum + unit.tile.y, 0) / units.length
    expect(averageRow(battle.units.filter((unit) => unit.side === 'party'))).toBe(middleRow)
    const boss = battle.units.find((unit) => unit.kind === 'boss')!
    expect(Math.abs(boss.tile.y - middleRow)).toBeLessThanOrEqual(1)
    expect(battle.units.every((unit) => unit.tile.y >= 0 && unit.tile.y < battle.map.rows)).toBe(true)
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

describe('createBattle with next-battle changes from quest events', () => {
  it('adds next-battle buffs on top of the quest’s stat changes, for that hero only', () => {
    const plain = battleFor().units.find((unit) => unit.id === 'a1')!
    const buffed = battleFor({
      statBonus: { a1: { strength: 1 } },
      nextFight: { ...emptyNextFight(), buffs: { a1: { strength: 2 } } },
    })
    expect(buffed.units.find((unit) => unit.id === 'a1')!.attack).toBe(plain.attack + 3)
    expect(buffed.units.find((unit) => unit.id === 'a2')!.attack).toBe(battleFor().units.find((unit) => unit.id === 'a2')!.attack)
  })

  it('makes the minions tougher or weaker by enemyHp and enemyAttack, but not the boss', () => {
    const plain = battleFor()
    const tougher = battleFor({ nextFight: { ...emptyNextFight(), enemyHp: 50, enemyAttack: -50 } })
    const minion = (battle: ReturnType<typeof battleFor>) => battle.units.find((unit) => unit.id === 'e1')!
    const boss = (battle: ReturnType<typeof battleFor>) => battle.units.find((unit) => unit.id === 'boss')!
    expect(minion(tougher).maxHp).toBe(Math.round(minion(plain).maxHp * 1.5))
    expect(minion(tougher).hp).toBe(minion(tougher).maxHp)
    expect(minion(tougher).attack).toBe(Math.round(minion(plain).attack * 0.5))
    expect(boss(tougher).maxHp).toBe(boss(plain).maxHp)
  })
})


describe('createBattle at a challenge rating', () => {
  const enemies = (battle: ReturnType<typeof battleFor>) => battle.units.filter((unit) => unit.side === 'enemy')

  it('is the same battle at CR 1 as with no CR given', () => {
    expect(battleFor({ challengeRating: 1 })).toEqual(battleFor())
  })

  it('makes every enemy, the boss included, tougher at a higher CR', () => {
    const easy = enemies(battleFor())
    const hard = enemies(battleFor({ challengeRating: 2 }))
    expect(hard.map((unit) => unit.kind)).toEqual(easy.map((unit) => unit.kind))
    hard.forEach((unit, index) => expect(unit.maxHp).toBeGreaterThan(easy[index].maxHp))
  })
})
