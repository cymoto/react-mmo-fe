/**
 * The 'hunter' tag (mounted undead knights): it rides down the adventurer
 * who is easiest to kill, meaning the least HP left plus HUNTER_DEFENSE_WEIGHT
 * for each point of defense (Toughness plus armor). See huntScore in targeting.ts.
 */
import { describe, expect, it } from 'vitest'
import { HUNTER_DEFENSE_WEIGHT } from '../../../config/ai'
import { structureUnit } from '../../board/structures'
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
  it('goes for the adventurer with less defense, even if a tougher one with the same HP is closer', () => {
    const armored = makePlayer('tank', 6, 0, { hp: 12, defense: 6 })
    const frail = makePlayer('mage', 0, 5, { hp: 12, defense: 0 })
    const knight = hunterAt(7, 0)
    expect(chooseTarget(makeTestBattle([armored, frail, knight]), knight)?.id).toBe('mage')
  })

  it('goes for the adventurer with less HP left, even if a healthier one with the same defense is closer', () => {
    const healthy = makePlayer('mira', 6, 0, { hp: 20, defense: 1 })
    const hurt = makePlayer('bram', 0, 5, { hp: 5, defense: 1 })
    const knight = hunterAt(7, 0)
    expect(chooseTarget(makeTestBattle([healthy, hurt, knight]), knight)?.id).toBe('bram')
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

  it('uses the defense weight from the config: one point of score less is enough', () => {
    const armored = makePlayer('tank', 6, 0, { hp: 5, defense: 2 })
    const bare = makePlayer('mage', 0, 5, { hp: 5 + 2 * HUNTER_DEFENSE_WEIGHT - 1, defense: 0 })
    const knight = hunterAt(7, 0)
    expect(chooseTarget(makeTestBattle([armored, bare, knight]), knight)?.id).toBe('mage')
  })

  it('breaks a tie in score by going for the nearest', () => {
    const near = makePlayer('near', 4, 0, { hp: 8, defense: 1 })
    const far = makePlayer('far', 0, 5, { hp: 8, defense: 1 })
    const knight = hunterAt(7, 0)
    expect(chooseTarget(makeTestBattle([far, near, knight]), knight)?.id).toBe('near')
  })

  it('skips the easiest kill when it has no path to them', () => {
    const walls = [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }]
    const shutIn = makePlayer('bram', 0, 0, { hp: 1, defense: 0 })
    const open = makePlayer('mira', 0, 5, { hp: 20, defense: 5 })
    const knight = hunterAt(7, 0)
    expect(chooseTarget(makeTestBattle([shutIn, open, knight], { map: testMap(walls) }), knight)?.id).toBe('mira')
  })

  it('ignores fallen adventurers', () => {
    const fallen = makePlayer('fallen', 6, 0, { hp: 0, defense: 0 })
    const alive = makePlayer('mira', 0, 5, { hp: 20, defense: 5 })
    const knight = hunterAt(7, 0)
    expect(chooseTarget(makeTestBattle([fallen, alive, knight]), knight)?.id).toBe('mira')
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
