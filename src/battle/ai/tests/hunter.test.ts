/**
 * The 'hunter' tag (mounted undead knights): it rides down the adventurer
 * who is easiest to kill, meaning the least HP left plus HUNTER_DEFENSE_WEIGHT
 * for each point of defense (Toughness plus armor). See huntScore in targeting.ts.
 */
import { describe, expect, it } from 'vitest'
import { HUNTER_DEFENSE_WEIGHT } from '../../../config/ai'
import { structureUnit } from '../../board/structures'
import type { BattleMap } from '../../grid'
import type { BattleUnit } from '../../units'
import { makeTestBattle } from '../../tests/testBattle'
import { decideTurn } from '../decideTurn'
import { chooseTarget, huntScore } from '../targeting/targeting'
import { makeEnemy, makePlayer, testMap } from './testAi'

const hunterAt = (x: number, y: number) => makeEnemy('e1', x, y, ['hunter'])

describe('huntScore', () => {
  it('is the HP left plus HUNTER_DEFENSE_WEIGHT for each point of defense', () => {
    const hero = makePlayer('a1', 0, 0, { hp: 7, defense: 3 })
    expect(huntScore(hero)).toBe(7 + 3 * HUNTER_DEFENSE_WEIGHT)
  })

  it('counts a fallen adventurer’s HP as 0, not less', () => {
    expect(huntScore(makePlayer('a1', 0, 0, { hp: -2, defense: 0 }))).toBe(0)
  })
})

describe('a hunter picking a target', () => {
  // Simple picks, each with the knight at (7,0): the heroes in the battle, the map
  // (open if left out) and who it goes for.
  const knightCases: { name: string; heroes: BattleUnit[]; map?: BattleMap; target: string }[] = [
    {
      name: 'goes for less defense, even past a tougher hero with the same HP who is closer',
      heroes: [makePlayer('tank', 6, 0, { hp: 12, defense: 6 }), makePlayer('mage', 0, 5, { hp: 12, defense: 0 })],
      target: 'mage',
    },
    {
      name: 'goes for less HP left, even past a healthier hero with the same defense who is closer',
      heroes: [makePlayer('mira', 6, 0, { hp: 20, defense: 1 }), makePlayer('bram', 0, 5, { hp: 5, defense: 1 })],
      target: 'bram',
    },
    {
      name: 'uses the defense weight from the config: one point of score less is enough',
      heroes: [makePlayer('tank', 6, 0, { hp: 5, defense: 2 }), makePlayer('mage', 0, 5, { hp: 5 + 2 * HUNTER_DEFENSE_WEIGHT - 1, defense: 0 })],
      target: 'mage',
    },
    {
      name: 'breaks a tie in score by going for the nearest',
      heroes: [makePlayer('far', 0, 5, { hp: 8, defense: 1 }), makePlayer('near', 4, 0, { hp: 8, defense: 1 })],
      target: 'near',
    },
    {
      name: 'skips the easiest kill when it has no path to them',
      heroes: [makePlayer('bram', 0, 0, { hp: 1, defense: 0 }), makePlayer('mira', 0, 5, { hp: 20, defense: 5 })],
      map: testMap([{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }]),
      target: 'mira',
    },
    {
      name: 'ignores fallen adventurers',
      heroes: [makePlayer('fallen', 6, 0, { hp: 0, defense: 0 }), makePlayer('mira', 0, 5, { hp: 20, defense: 5 })],
      target: 'mira',
    },
  ]

  it.each(knightCases)('$name', ({ heroes, map, target }) => {
    const knight = hunterAt(7, 0)
    expect(chooseTarget(makeTestBattle([...heroes, knight], map ? { map } : {}), knight)?.id).toBe(target)
  })

  it('weighs HP and defense together: a hurt hero in heavy armor can still be the harder kill', () => {
    // An assassin only looks at HP and would pick the knight in plate.
    const plated = makePlayer('plate', 0, 5, { hp: 5, defense: 6 })
    const robed = makePlayer('robe', 0, 0, { hp: 9, defense: 0 })
    const knight = hunterAt(7, 0)
    expect(huntScore(robed)).toBeLessThan(huntScore(plated))
    expect(chooseTarget(makeTestBattle([plated, robed, knight]), knight)?.id).toBe('robe')
    const hound = makeEnemy('e1', 7, 0, ['assassin'])
    expect(chooseTarget(makeTestBattle([plated, robed, hound]), hound)?.id).toBe('plate')
  })

  it('still goes for the convoy’s cart first in an ambush', () => {
    const frail = makePlayer('t', 6, 2, { hp: 1, defense: 0 })
    const cart = structureUnit('cart', 'cart', { x: 1, y: 2 })
    const knight = hunterAt(7, 2)
    expect(chooseTarget(makeTestBattle([frail, cart, knight]), knight)?.id).toBe('cart')
  })

  it('when listed after another targeting tag, that tag comes first', () => {
    // Bram is the stronger caster; Mira is the easier kill.
    const mira = makePlayer('mira', 6, 0, { hp: 4, defense: 0, spellPower: 0 })
    const bram = makePlayer('bram', 0, 5, { hp: 20, defense: 5, spellPower: 8 })
    const casterFirst = makeEnemy('e1', 7, 0, ['mage_hunter', 'hunter'])
    const killFirst = makeEnemy('e1', 7, 0, ['hunter', 'mage_hunter'])
    expect(chooseTarget(makeTestBattle([mira, bram, casterFirst]), casterFirst)?.id).toBe('bram')
    expect(chooseTarget(makeTestBattle([mira, bram, killFirst]), killFirst)?.id).toBe('mira')
  })
})

describe('a hunter’s turn', () => {
  it('rides past a closer, tougher adventurer to hit the easiest kill', () => {
    const tank = makePlayer('tank', 5, 0, { hp: 20, defense: 6 })
    const mage = makePlayer('mage', 1, 0, { hp: 8, defense: 0 })
    const knight = makeEnemy('e1', 7, 2, ['hunter'], { moveRange: 8 })
    const plan = decideTurn(makeTestBattle([tank, mage, knight]), 'e1')
    expect(plan.mode).toBe('attacking')
    expect(plan.targetId).toBe('mage')
  })

  it('is no guardian or coward: it attacks even when hurt', () => {
    const mage = makePlayer('mage', 2, 0, { hp: 8, defense: 0 })
    const knight = makeEnemy('e1', 4, 0, ['hunter'], { hp: 1, maxHp: 20 })
    expect(decideTurn(makeTestBattle([mage, knight]), 'e1')).toMatchObject({ mode: 'attacking', targetId: 'mage' })
  })
})
