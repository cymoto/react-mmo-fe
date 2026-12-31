/**
 * The enemy AI knows a hit on the ally Penelope guards is a hit on her (n): when it picks who to go
 * after by HP (an assassin, a hunter, the last tie-breaker) or who to hit from where it stopped, it
 * counts the guarded ally as having her HP and defense.
 */
import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../battle/tests/testBattle'
import { chooseTarget } from '../../../battle/ai/targeting/targeting'
import { whoToHitFrom } from '../../../battle/ai/targeting/whoToHit'
import { makeEnemy, makePlayer } from '../../../battle/ai/tests/testAi'
import type { Battle } from '../../../battle/battleState'
import { withGuardLink } from '../guardLinks'

// Bran is nearly down but Penelope (40 HP) guards him; Mira has 10 HP and nobody guarding her.
const penelope = makePlayer('pen', 0, 3, { hp: 40, defense: 6, uniqueHeroId: 'penelope' })
const bran = makePlayer('bran', 1, 3, { hp: 3 })
const mira = makePlayer('mira', 6, 3, { hp: 10 })
const guarded = (enemy = makeEnemy('e1', 7, 0, ['assassin'])): Battle => {
  const battle = makeTestBattle([penelope, bran, mira, enemy])
  return { ...battle, units: withGuardLink(battle.units, penelope, bran) }
}

describe('picking who to go after', () => {
  it('an assassin skips the guarded ally: hitting him means hitting her', () => {
    const battle = guarded()
    expect(chooseTarget(battle, battle.units[3])?.id).toBe('mira')
  })

  it('without the guard it goes for him', () => {
    const hound = makeEnemy('e1', 7, 0, ['assassin'])
    expect(chooseTarget(makeTestBattle([penelope, bran, mira, hound]), hound)?.id).toBe('bran')
  })
})

describe('who to hit from where it stopped', () => {
  it('the weakest in reach counts the guarded ally as her', () => {
    const skeleton = makeEnemy('e1', 1, 2, ['brute'])
    const close = makePlayer('mira', 2, 2, { hp: 10 })
    const unguarded = makeTestBattle([penelope, bran, close, skeleton])
    const battle = { ...unguarded, units: withGuardLink(unguarded.units, penelope, bran) }
    // From (1,2) it can hit Bran (below) and Mira (right).
    expect(whoToHitFrom(unguarded, skeleton, { x: 1, y: 2 }, undefined)?.id).toBe('bran')
    expect(whoToHitFrom(battle, skeleton, { x: 1, y: 2 }, undefined)?.id).toBe('mira')
  })
})
