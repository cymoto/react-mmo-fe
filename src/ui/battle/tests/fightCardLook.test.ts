import { describe, expect, it } from 'vitest'
import type { FightScene } from '../../../battle/scenes'
import { actingRow, affectedUnits, backgroundFor, facesWrongWay } from '../fightCardLook'
import { testBattle, testEnemy, testUnit } from './fixtures'

describe('facesWrongWay', () => {
  it('mirrors an enemy on the left and a hero on the right', () => {
    expect(facesWrongWay('attacker', 'enemy')).toBe(true)
    expect(facesWrongWay('defender', 'party')).toBe(true)
  })

  it('leaves a hero on the left and an enemy on the right as drawn', () => {
    expect(facesWrongWay('attacker', 'party')).toBe(false)
    expect(facesWrongWay('defender', 'enemy')).toBe(false)
  })
})

describe('backgroundFor', () => {
  it('uses the terrain tile pictures', () => {
    expect(backgroundFor('plains')).toBe('/art/tiles/grass.svg')
    expect(backgroundFor('forest')).toBe('/art/tiles/forest.svg')
  })
})

describe('actingRow', () => {
  it("plays an enemy's attack row, and a caster's cast row", () => {
    expect(actingRow(testEnemy(), 'attacks')).toBe('attack')
    expect(actingRow(testUnit(), 'casts Heal')).toBe('cast')
  })

  it('swings bare-handed', () => {
    expect(actingRow(testUnit({ weapon: null }), 'attacks')).toBe('swing')
  })
})

describe('affectedUnits', () => {
  it('pairs each result with its unit and skips anyone gone from the battle', () => {
    const hero = testUnit()
    const scene: FightScene = {
      id: 1,
      actorId: 'e1',
      action: 'attacks',
      terrain: 'plains',
      results: [
        { unitId: 'a1', change: 'hit', amount: 3 },
        { unitId: 'gone', change: 'hit', amount: 3 },
      ],
    }
    expect(affectedUnits(testBattle([hero, testEnemy()]), scene)).toEqual([{ unit: hero, result: scene.results[0] }])
  })
})
