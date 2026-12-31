/**
 * Vairess hits back (n: "she counter attacks in melee"; see fistCounter.ts): she can't parry, so
 * unlike a lance and shield she doesn't wait for the arrow game. When an enemy's melee hit on her
 * lands and she's still standing, she punches it back straight away. A shot from further off brings
 * no counter, and an ordinary hero who can't parry still doesn't hit back.
 */
import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { findUnit } from '../../../battle/battleState'
import { makeTestBattle } from '../../../battle/tests/testBattle'
import { makeTestUnit } from '../../../battle/tests/testUnit'
import { carryOutPlan } from '../../../battle/turns/enemyAction'
import type { BattleUnit } from '../../../battle/units'

const dice = () => new SeededDice(5)
const map = { cols: 8, rows: 6, walls: [], lakes: [], forests: [] }
const vairess = makeTestUnit({ id: 'vairess', name: 'Vairess', uniqueHeroId: 'vairess', tile: { x: 1, y: 1 }, hp: 30, maxHp: 30, attack: 12, counterAttack: true, noDodge: true })
const bandit = (changes: Partial<BattleUnit> = {}) =>
  makeTestUnit({ id: 'e1', name: 'Bandit', side: 'enemy', tile: { x: 2, y: 1 }, hp: 40, maxHp: 40, attack: 4, noDodge: true, ...changes })
const plan = (moveTo = { x: 2, y: 1 }) => ({ mode: 'aggressive' as never, moveTo, targetId: 'vairess' })
const notes = { slow: false, shielded: false }

/** The enemy hits the hero from where it stands; how much HP the enemy has left afterwards. */
const enemyHpAfterHitting = (hero: BattleUnit, enemy: BattleUnit): number => {
  const battle = makeTestBattle([hero, enemy], { map })
  return findUnit(carryOutPlan(battle, enemy, plan(enemy.tile), dice(), notes, []), 'e1')!.hp
}

describe('Vairess’s counter attack', () => {
  it('punches back at a melee hit she lives through', () => {
    expect(enemyHpAfterHitting(vairess, bandit())).toBeLessThan(40)
  })

  it('not at a hit from further away', () => {
    expect(enemyHpAfterHitting(vairess, bandit({ tile: { x: 4, y: 1 }, attackRange: 3 }))).toBe(40)
  })

  it('not once she has fallen', () => {
    expect(enemyHpAfterHitting({ ...vairess, hp: 1 }, bandit({ attack: 50 }))).toBe(40)
  })

  it('an ordinary hero who can’t parry still doesn’t hit back', () => {
    expect(enemyHpAfterHitting({ ...vairess, uniqueHeroId: undefined }, bandit())).toBe(40)
  })
})
