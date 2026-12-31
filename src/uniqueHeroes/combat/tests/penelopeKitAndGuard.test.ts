/**
 * Penelope's club kit and her Bodyguard working together (they were built side by side):
 * - one action a turn both ways: a real smash greys out Bodyguard, a real Bodyguard greys out Attack;
 * - her heal comes only from her own smash, by the damage that landed: a hit she takes for the ally
 *   she guards comes from an enemy, so it heals nobody.
 */
import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { findUnit, type Battle } from '../../../battle/battleState'
import { makeTestBattle } from '../../../battle/tests/testBattle'
import { makeTestUnit } from '../../../battle/tests/testUnit'
import { attackUnit } from '../../../battle/turns/playerTurn'
import { canAttack } from '../../../battle/attacks/reach'
import { strike } from '../../../battle/attacks/strike'
import { bodyguardAlly, canBodyguard } from '../bodyguard'

const dice = () => new SeededDice(5)
const penelope = makeTestUnit({ id: 'pen', name: 'Penelope', uniqueHeroId: 'penelope', tile: { x: 2, y: 2 }, hp: 30, maxHp: 44, defense: 0 })
const bran = makeTestUnit({ id: 'bran', name: 'Bran', tile: { x: 3, y: 2 }, hp: 20, maxHp: 20 })
// Far off and hasn't acted, so neither action ends the turn.
const far = makeTestUnit({ id: 'far', name: 'Far', tile: { x: 7, y: 5 } })
const bandit = makeTestUnit({ id: 'e', name: 'Bandit', side: 'enemy', tile: { x: 2, y: 3 }, hp: 200, maxHp: 200, attack: 12, noDodge: true })
const start = (): Battle => makeTestBattle([{ ...penelope, noDodge: true }, bran, far, bandit])
const unit = (battle: Battle, id: string) => findUnit(battle, id)!

describe('one action a turn: guard OR attack', () => {
  it('after a real smash, Bodyguard is greyed out', () => {
    const smashed = attackUnit(start(), 'pen', 'e', dice())
    expect(canBodyguard(smashed, unit(smashed, 'pen'))).toBe(false)
  })

  it('after a real Bodyguard, Attack is greyed out', () => {
    const guarded = bodyguardAlly(start(), 'pen', 'bran', dice())
    expect(canAttack(unit(guarded, 'pen'), unit(guarded, 'e'), guarded.map)).toBe(false)
  })
})

describe('her heal and the hits she takes for an ally', () => {
  it('a hit she takes for the ally lands on her and heals nobody', () => {
    const guarded = bodyguardAlly(start(), 'pen', 'bran', dice())
    const hit = strike(guarded, 'e', 'bran', dice())
    expect(unit(hit, 'bran').hp).toBe(20)
    expect(unit(hit, 'pen').hp).toBeLessThan(30)
    expect(hit.log.some((line) => line.includes('heals'))).toBe(false)
  })
})
