import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../tests/testBattle'
import { distance } from '../../../grid'
import { SPELLS } from '../../../magic/spells'
import type { BattleUnit } from '../../../units'
import { isBadlyHurt, planHeal } from '../healing'
import { HEAL_BELOW } from '../../../../config/ai'
import { makeEnemy, makePlayer, testMap } from '../../tests/testAi'

/** An enemy priest who knows Heal and has the divinity to cast it. */
const makePriest = (x: number, y: number, overrides: Partial<BattleUnit> = {}) =>
  makeEnemy('priest', x, y, ['vulnerable'], { spells: ['heal'], divinity: 9, maxDivinity: 9, miraclePower: 2, ...overrides })

const hero = makePlayer('a1', 0, 0)
const healRange = SPELLS.heal.range

describe('planHeal', () => {
  it('heals a badly hurt ally from a tile within the spell range', () => {
    const hurt = makeEnemy('e1', 5, 3, ['brute'], { hp: 4, maxHp: 20 })
    const plan = planHeal(makeTestBattle([hero, hurt, makePriest(7, 3)]), makePriest(7, 3), 3)!
    expect(plan.targetId).toBe('e1')
    expect(plan.spell).toBe('heal')
    expect(distance(plan.moveTo, hurt.tile)).toBeLessThanOrEqual(healRange)
  })

  it('of the tiles in range, stands on the one furthest from the adventurers', () => {
    const hurt = makeEnemy('e1', 5, 3, ['brute'], { hp: 4, maxHp: 20 })
    const priest = makePriest(7, 3)
    const plan = planHeal(makeTestBattle([hero, hurt, priest]), priest, 3)!
    // The tiles within range of the ally that are furthest from the hero in the top-left corner
    // (like (7,3) or (5,5)) are 10 steps from the hero; nothing in range is further.
    expect(distance(plan.moveTo, hero.tile)).toBe(10)
    expect(distance(plan.moveTo, hurt.tile)).toBeLessThanOrEqual(healRange)
  })

  it('heals itself when it is the one most hurt, without needing to walk anywhere special', () => {
    const priest = makePriest(7, 5, { hp: 2, maxHp: 20 })
    const scratched = makeEnemy('e1', 1, 5, ['brute'], { hp: 13, maxHp: 20 })
    expect(planHeal(makeTestBattle([hero, scratched, priest]), priest, 3)?.targetId).toBe('priest')
  })

  it('skips an ally it cannot get within range of this turn, and heals the next one it can', () => {
    const farAway = makeEnemy('far', 0, 5, ['brute'], { hp: 1, maxHp: 20 })
    const nearby = makeEnemy('near', 6, 5, ['brute'], { hp: 8, maxHp: 20 })
    const priest = makePriest(7, 5)
    expect(planHeal(makeTestBattle([hero, farAway, nearby, priest]), priest, 3)?.targetId).toBe('near')
  })

  it('needs a clear line to the ally: a mountain in between blocks the spell, a lake does not', () => {
    // The priest can't walk this turn (move range 0) and the ally is 2 tiles away, with (6,0) in between.
    const hurt = makeEnemy('e1', 5, 0, ['brute'], { hp: 1, maxHp: 20 })
    const priest = makePriest(7, 0)
    const battleOn = (map: ReturnType<typeof testMap>) => makeTestBattle([makePlayer('a1', 0, 5), hurt, priest], { map })
    expect(planHeal(battleOn(testMap()), priest, 0)?.targetId).toBe('e1')
    expect(planHeal(battleOn(testMap([{ x: 6, y: 0 }])), priest, 0)).toBeNull()
    expect(planHeal(battleOn(testMap([], [{ x: 6, y: 0 }])), priest, 0)?.targetId).toBe('e1')
  })

  it(`does nothing while everyone has at least ${HEAL_BELOW * 100}% of their HP`, () => {
    const justFine = makeEnemy('e1', 6, 3, ['brute'], { hp: 14, maxHp: 20 })
    const priest = makePriest(7, 3)
    expect(planHeal(makeTestBattle([hero, justFine, priest]), priest, 3)).toBeNull()
  })

  it('does nothing without a healing spell, or without the divinity to pay for one', () => {
    const hurt = makeEnemy('e1', 6, 3, ['brute'], { hp: 1, maxHp: 20 })
    const noSpell = makePriest(7, 3, { spells: [] })
    const broke = makePriest(7, 3, { divinity: SPELLS.heal.cost - 1 })
    expect(planHeal(makeTestBattle([hero, hurt, noSpell]), noSpell, 3)).toBeNull()
    expect(planHeal(makeTestBattle([hero, hurt, broke]), broke, 3)).toBeNull()
  })
})

describe('isBadlyHurt', () => {
  it('is true only below HEAL_BELOW of max HP', () => {
    const at = (hp: number) => makeEnemy('e1', 0, 0, ['brute'], { hp, maxHp: 100 })
    expect(isBadlyHurt(at(HEAL_BELOW * 100 - 1))).toBe(true)
    expect(isBadlyHurt(at(HEAL_BELOW * 100))).toBe(false)
    expect(isBadlyHurt(at(100))).toBe(false)
  })
})
