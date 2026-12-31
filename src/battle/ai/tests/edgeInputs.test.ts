/**
 * Edge inputs for the enemy AI: two units wrongly on one tile (an older save
 * or a bug elsewhere) and a unit with no most HP.
 *
 * Why: the AI picks "the best of these walks" with reduce(), which throws on
 * an empty list, and a throw during the enemy turn blanks the whole page.
 * (Endless scores, Infinity for "can't get there", sorting cleanly is in ranking.test.ts.)
 */
import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { runEnemyPhase } from '../../turns/enemyPhase'
import { tileToAttack, tileToFlee } from '../movement/movement'
import { isBadlyHurt } from '../healing/healing'
import { makeTestBattle } from '../../tests/testBattle'
import { makeEnemy, makePlayer } from './testAi'

describe('the AI when two units share a tile', () => {
  const hero = makePlayer('a1', 0, 0)
  const first = makeEnemy('e1', 5, 3, ['brute'])
  const second = makeEnemy('e2', 5, 3, ['coward'])
  const battle = makeTestBattle([hero, first, second])

  it('still finds a tile to charge to or flee to for each of them', () => {
    expect(tileToAttack(battle, second, hero, 3)).toBeDefined()
    expect(tileToFlee(battle, second, 3)).toBeDefined()
  })

  it('stays put, instead of breaking, when it can’t move at all (a move range of 0)', () => {
    expect(tileToFlee(battle, second, 0)).toEqual({ x: 5, y: 3 })
    expect(tileToAttack(battle, second, hero, 0)).toEqual({ x: 5, y: 3 })
  })

  it('plays the whole enemy turn without breaking', () => {
    expect(() => runEnemyPhase(battle, new SeededDice(1))).not.toThrow()
  })
})

describe('isBadlyHurt with edge HP', () => {
  it('is false (no heal) for a unit with no most HP at all, instead of a NaN share', () => {
    expect(isBadlyHurt(makePlayer('a1', 0, 0, { hp: 0, maxHp: 0 }))).toBe(false)
  })
})
