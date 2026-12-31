/**
 * Penelope's spiked club (n, see clubHeal.ts): a heavy smash at the next tile through the Great
 * Hammer's hard strike game. Every hit heals her 10% of the damage that landed (after the enemy's
 * defense), rounded down, at least 1 on a hit, nothing on a miss, never past her most HP. A smash
 * uses up her one action that turn (splitTurn.attacked, see oneAction.ts), so Bodyguard can't follow it.
 */
import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { findUnit, type Battle } from '../../../battle/battleState'
import { makeTestBattle } from '../../../battle/tests/testBattle'
import { makeTestUnit } from '../../../battle/tests/testUnit'
import { attackUnit, canAttack } from '../../../battle/turns/playerTurn'
import { strikeDifficultyOf, strikeZonesFor } from '../../../battle/minigames/strikeAttempt'
import { STRIKE_DIFFICULTIES } from '../../../config/strikeGame'
import type { BattleUnit } from '../../../battle/units'
import { clubHeal, clubHealFor } from '../clubHeal'
import { hasAttackedThisTurn } from '../oneAction'
import { PENELOPE_CLUB } from '../../tests/heroKits'

const map = { cols: 8, rows: 6, walls: [], lakes: [], forests: [] }
const penelope = makeTestUnit({ id: 'penelope', name: 'Penelope', uniqueHeroId: 'penelope', tile: { x: 1, y: 1 }, hp: 20, maxHp: 44, attack: 22 })
const friend = makeTestUnit({ id: 'a2', name: 'Friend', tile: { x: 7, y: 5 } })
const bandit = (changes: Partial<BattleUnit> = {}) =>
  makeTestUnit({ id: 'e1', name: 'Bandit', side: 'enemy', tile: { x: 2, y: 1 }, hp: 200, maxHp: 200, defense: 0, noDodge: true, ...changes })
const her = (battle: Battle) => findUnit(battle, 'penelope')!
const banditOf = (battle: Battle) => findUnit(battle, 'e1')!

/** Penelope smashes the bandit (a plain hit, no strike game); the battle after. */
const smash = (hero: BattleUnit = penelope, enemy: BattleUnit = bandit(), seed = 3): Battle => {
  return attackUnit(makeTestBattle([hero, friend, enemy], { map }), 'penelope', 'e1', new SeededDice(seed))
}

describe('how much a hit heals her', () => {
  it('is 10% of the damage that landed, rounded down (n)', () => {
    expect(PENELOPE_CLUB.healShare).toBe(0.1)
    expect(clubHealFor(PENELOPE_CLUB, 25)).toBe(2)
    expect(clubHealFor(PENELOPE_CLUB, 30)).toBe(3)
  })

  it('is at least 1 on a hit, even a small one or one a Barrier took all of', () => {
    expect(clubHealFor(PENELOPE_CLUB, 5)).toBe(1)
    expect(clubHealFor(PENELOPE_CLUB, 0)).toBe(1)
  })
})

describe('her smash', () => {
  it('heals her 10% of the damage it did', () => {
    const after = smash()
    const damage = 200 - banditOf(after).hp
    expect(damage).toBeGreaterThan(0)
    expect(her(after).hp).toBe(20 + clubHealFor(PENELOPE_CLUB, damage))
  })

  it('says so in the log', () => {
    const after = smash()
    expect(after.log.some((line) => line.includes('Penelope') && line.includes('heals'))).toBe(true)
  })

  it('never heals her past her most HP', () => {
    expect(her(smash({ ...penelope, hp: 44 })).hp).toBe(44)
    expect(her(smash({ ...penelope, hp: 43 })).hp).toBe(44)
  })

  it('heals nothing when the enemy dodges it', () => {
    let dodges = 0
    for (let seed = 1; seed <= 30; seed++) {
      const after = smash(penelope, bandit({ noDodge: false, agility: 40 }), seed)
      if (banditOf(after).hp < 200) continue
      dodges++
      expect(her(after).hp).toBe(20)
    }
    expect(dodges).toBeGreaterThan(0)
  })

  it('heals nobody else: an ordinary hero’s hit heals nothing', () => {
    expect(her(smash({ ...penelope, uniqueHeroId: undefined })).hp).toBe(20)
  })

  it('can’t be made once her action this turn is used up (by Bodyguard, n: guard or attack)', () => {
    const guarded = { ...penelope, splitTurn: { shot: false, slashed: false, stepsUsed: 0, attacked: true } }
    expect(canAttack(penelope, bandit(), map)).toBe(true)
    expect(canAttack(guarded, bandit(), map)).toBe(false)
  })

  it('uses up her action this turn, so Bodyguard can’t follow it (n: guard or attack)', () => {
    expect(hasAttackedThisTurn(her(smash()))).toBe(true)
  })
})

describe('clubHeal on its own', () => {
  it('leaves a unit with no club as it was', () => {
    const battle = makeTestBattle([{ ...penelope, uniqueHeroId: undefined }, friend], { map })
    expect(clubHeal(battle, 'penelope', 30)).toBe(battle)
  })
})

describe('her strike game', () => {
  it('is the Great Hammer’s: hard to land (n)', () => {
    expect(strikeDifficultyOf(penelope)).toBe(STRIKE_DIFFICULTIES[PENELOPE_CLUB.strikeDifficulty])
    expect(strikeDifficultyOf(penelope)).toBe(STRIKE_DIFFICULTIES.brutal)
    expect(strikeZonesFor(penelope).greenHalfWidth).toBeLessThan(strikeZonesFor(friend).greenHalfWidth)
  })
})
