import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { emptySupplies } from '../../../map/resources'
import { emptyNextFight } from '../../../quests/story/context'
import { BOSS_UNIT_ID } from '../../enemies/enemyUnits'
import { isCart } from '../../board/structures'
import { createAidConvoyBattle, type AidConvoySetup } from '../aidConvoyBattle'
import { fightEnemyCount } from '../fightLineup'
import { tileKey } from '../../grid'

const mira = makeTestAdventurer({ id: 'a1', name: 'Mira' })
const bram = makeTestAdventurer({ id: 'a2', name: 'Bram' })

const setup = (overrides: Partial<AidConvoySetup> = {}): AidConvoySetup => ({
  party: [mira, bram],
  mustSurvive: 'a1',
  hp: { a1: 20, a2: 15 },
  statBonus: {},
  nextFight: emptyNextFight(),
  strength: 1,
  challengeRating: 1,
  supplies: { ...emptySupplies(), arrows: 7 },
  dice: new SeededDice(3),
  ...overrides,
})

describe('createAidConvoyBattle', () => {
  it('puts the heroes round the convoy’s 7 carts, with raiders from the edges and no boss', () => {
    const battle = createAidConvoyBattle(setup())
    expect(battle.result).toBe('fighting')
    expect(battle.units.filter(isCart)).toHaveLength(7)
    const heroes = battle.units.filter((unit) => unit.side === 'party' && !isCart(unit))
    expect(heroes.map((unit) => [unit.id, unit.hp])).toEqual([
      ['a1', 20],
      ['a2', 15],
    ])
    expect(heroes[0].mustSurvive).toBe(true)
    const enemies = battle.units.filter((unit) => unit.side === 'enemy')
    expect(enemies).toHaveLength(fightEnemyCount(1))
    expect(enemies.some((unit) => unit.id === BOSS_UNIT_ID)).toBe(false)
    // Nobody shares a tile.
    expect(new Set(battle.units.map((unit) => tileKey(unit.tile))).size).toBe(battle.units.length)
  })

  it('brings the quest’s own supplies, more raiders for a stronger convoy, and leaves out anyone who has fallen', () => {
    const battle = createAidConvoyBattle(setup({ strength: 4, hp: { a1: 20, a2: 0 } }))
    expect(battle.supplies.arrows).toBe(7)
    expect(battle.units.filter((unit) => unit.side === 'enemy').length).toBe(fightEnemyCount(4))
    expect(battle.units.map((unit) => unit.id)).not.toContain('a2')
  })

  it('makes the same battle from the same dice', () => {
    expect(createAidConvoyBattle(setup())).toEqual(createAidConvoyBattle(setup()))
  })
})
