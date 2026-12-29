/**
 * Every enemy and every boss must be able to hurt a hero. n found the rock troll
 * "always does 0 dmg": its attack of 4 was too low to get through armor, so every
 * boulder was knocked down to the 1-damage floor, and a Barrier took that last 1 away.
 */
import { describe, expect, it } from 'vitest'
import { BOSSES, ENEMIES } from '../../../config/enemies'
import { attackDamage, damageRange } from '../../attacks/combat'
import type { BattleUnit } from '../../units'
import { bossUnit, enemyUnit } from '../enemyUnits'

/** Where the test units stand (it doesn't matter for damage). */
const SOMEWHERE = { x: 0, y: 0 }

/**
 * A typical mid-game hero: Toughness 4 in chain mail (armor 4), so defense 8, and
 * Wisdom 4, so resistance 4. Built from an enemy unit with its numbers swapped,
 * since only defense and resistance matter to the damage.
 */
const typicalHero = (): BattleUnit => {
  return { ...enemyUnit('skeleton', 'hero', SOMEWHERE), side: 'party', defense: 8, resistance: 4 }
}

/** The least damage this unit's normal attack can roll against the typical hero. */
const leastDamage = (attacker: BattleUnit): number => {
  return damageRange(attackDamage(attacker, typicalHero()), attacker).min
}

describe('every enemy can hurt a hero', () => {
  it.each(Object.keys(ENEMIES))('%s deals more than 0 damage to a typical hero', (kind) => {
    expect(leastDamage(enemyUnit(kind, 'e', SOMEWHERE))).toBeGreaterThan(0)
  })

  it.each(Object.keys(BOSSES))('%s deals more than 0 damage to a typical hero', (villain) => {
    expect(leastDamage(bossUnit(villain, 4, 100, SOMEWHERE))).toBeGreaterThan(0)
  })

  it('the rock troll gets through chain mail: more than the 1-damage floor, so a Barrier never stops it', () => {
    const troll = enemyUnit('rock_troll', 'troll', SOMEWHERE)
    expect(attackDamage(troll, typicalHero())).toBeGreaterThan(1)
  })
})
