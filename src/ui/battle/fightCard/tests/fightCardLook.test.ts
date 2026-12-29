import { describe, expect, it } from 'vitest'
import type { FightScene } from '../../../../battle/scenes/scenes'
import { actingRow, affectedUnits, backgroundFor, facesWrongWay, fighterBodyClass, fighterClass, parryKey, selfResult } from '../fightCardLook'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'

describe('facesWrongWay', () => {
  it('mirrors an enemy on the left and a hero on the right', () => {
    expect(facesWrongWay('attacker', testEnemy())).toBe(true)
    expect(facesWrongWay('defender', testUnit())).toBe(true)
  })

  it('leaves a hero on the left and an enemy on the right as drawn', () => {
    expect(facesWrongWay('attacker', testUnit())).toBe(false)
    expect(facesWrongWay('defender', testEnemy())).toBe(false)
  })

  it('a bandit is drawn facing right like a hero, so it is mirrored on the right instead', () => {
    const bandit = testEnemy({ kind: 'bandit', outfit: { armor: 'leather-armor', weapon: 'short-sword' } })
    expect(facesWrongWay('defender', bandit)).toBe(true)
    expect(facesWrongWay('attacker', bandit)).toBe(false)
  })

  it('never mirrors a cart or a door', () => {
    expect(facesWrongWay('defender', testUnit({ structure: 'door' }))).toBe(false)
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

describe('casting on yourself', () => {
  const heal = (unitId: string) => ({ unitId, change: 'heal' as const, amount: 5 })
  const castScene = (results: FightScene['results']): FightScene => ({ id: 1, actorId: 'a1', action: 'casts Heal', terrain: 'plains', results })

  it('leaves nobody on the right when the caster was the only one affected', () => {
    const hero = testUnit()
    expect(affectedUnits(testBattle([hero]), castScene([heal('a1')]))).toEqual([])
  })

  it('gives the caster’s own result, to show under them', () => {
    expect(selfResult(castScene([heal('a1')]))).toEqual(heal('a1'))
    expect(selfResult(castScene([heal('a2')]))).toBeNull()
  })
})

describe('fighterClass', () => {
  it('names the side of the card the fighter stands on (SceneEffect.tsx finds fighters by it)', () => {
    expect(fighterClass('attacker', false)).toBe('fighter fighter-attacker')
    expect(fighterClass('defender', false)).toBe('fighter fighter-defender')
  })

  it('adds fighter-in-place for one that stays put', () => {
    expect(fighterClass('attacker', true)).toBe('fighter fighter-attacker fighter-in-place')
  })

  it('adds fighter-smash for one smashing with a great hammer (its own motion replaces the hop)', () => {
    expect(fighterClass('attacker', false, true)).toBe('fighter fighter-attacker fighter-smash')
  })
})

describe('fighterBodyClass', () => {
  it('adds fighter-mirrored only when the picture has to be turned round', () => {
    expect(fighterBodyClass('attacker', testEnemy())).toBe('fighter-body fighter-mirrored')
    expect(fighterBodyClass('attacker', testUnit())).toBe('fighter-body')
  })
})

describe('parryKey', () => {
  it('changes with each attacker and as the enemies left to act get fewer', () => {
    const parry = { attackerId: 'e1', targetId: 'a1', arrows: [], enemiesLeft: ['e2', 'e3'], slow: false, shielded: false }
    const first = parryKey(testBattle([], { parry, turn: 2 }))
    const second = parryKey(testBattle([], { parry: { ...parry, attackerId: 'e2', enemiesLeft: ['e3'] }, turn: 2 }))
    expect(first).toBe('2-e1-a1-2')
    expect(second).not.toBe(first)
  })
})
