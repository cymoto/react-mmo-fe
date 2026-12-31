/**
 * Penelope's Bodyguard (n): using it on an ally next to her, the one-action rule both ways (a guard
 * greys out her smash, a smash greys out Bodyguard), and the guard ending at the start of your next turn.
 */
import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { findUnit, type Battle } from '../../../battle/battleState'
import { makeTestBattle } from '../../../battle/tests/testBattle'
import { makeTestUnit } from '../../../battle/tests/testUnit'
import { attackUnit, moveUnit } from '../../../battle/turns/playerTurn'
import { startPlayerTurn } from '../../../battle/turns/newTurn'
import { canAttack } from '../../../battle/attacks/reach'
import { bodyguardAlly, canBodyguard, guardableAllies, noBodyguardReason } from '../bodyguard'
import { guardOf } from '../guardLinks'
import { battleCommandOf, isBattleAction } from '../../../core/battleCommands'
import { LOCAL_PLAYER } from '../../../core/actions'

const dice = () => new SeededDice(5)
const penelope = makeTestUnit({ id: 'pen', name: 'Penelope', uniqueHeroId: 'penelope', tile: { x: 2, y: 2 }, moveRange: 3 })
const bran = makeTestUnit({ id: 'bran', name: 'Bran', tile: { x: 3, y: 2 } })
// Far off and hasn't acted, so using Bodyguard doesn't end the turn.
const far = makeTestUnit({ id: 'far', name: 'Far', tile: { x: 7, y: 5 } })
const bandit = makeTestUnit({ id: 'e', name: 'Bandit', side: 'enemy', tile: { x: 2, y: 3 }, hp: 50, maxHp: 50 })
const start = (units = [penelope, bran, far, bandit]): Battle => makeTestBattle(units)
const her = (battle: Battle) => findUnit(battle, 'pen')!
const unit = (battle: Battle, id: string) => findUnit(battle, id)!

describe('who she can guard', () => {
  it('any friendly unit on one of the 4 tiles next to her', () => {
    expect(guardableAllies(start(), penelope).map((ally) => ally.id)).toEqual(['bran'])
    expect(canBodyguard(start(), penelope)).toBe(true)
  })

  it('not an ally a diagonal away, an enemy, a fallen ally, or a cart or gate', () => {
    const diagonal = makeTestUnit({ id: 'd', tile: { x: 3, y: 3 } })
    const fallen = makeTestUnit({ id: 'f', tile: { x: 1, y: 2 }, hp: 0 })
    const cart = makeTestUnit({ id: 'cart', tile: { x: 2, y: 1 }, structure: 'cart' })
    const battle = start([penelope, diagonal, fallen, cart, bandit])
    expect(guardableAllies(battle, penelope)).toEqual([])
    expect(canBodyguard(battle, penelope)).toBe(false)
    expect(noBodyguardReason(battle, penelope)).toBe('No ally next to her')
  })

  it('nobody without Bodyguard can use it', () => {
    expect(canBodyguard(start(), bran)).toBe(false)
    const tried = bodyguardAlly(start(), 'bran', 'pen', dice())
    expect(tried.units).toEqual(start().units)
  })
})

describe('using Bodyguard', () => {
  it('ties her to the ally, writes it in the log, and leaves her ready to walk on', () => {
    const guarded = bodyguardAlly(start(), 'pen', 'bran', dice())
    expect(her(guarded).guarding).toBe('bran')
    expect(unit(guarded, 'bran').guardedBy).toBe('pen')
    expect(guardOf(guarded, unit(guarded, 'bran'))?.id).toBe('pen')
    expect(guarded.log.at(-1)).toBe('Penelope guards Bran.')
    expect(her(guarded).acted).toBe(false)
    expect(her(guarded).splitTurn?.guarded).toBe(true)
  })

  it('takes her attack: she can no longer attack this turn (n: guard OR attack)', () => {
    const guarded = bodyguardAlly(start(), 'pen', 'bran', dice())
    expect(canAttack(her(guarded), unit(guarded, 'e'), guarded.map)).toBe(false)
    expect(attackUnit(guarded, 'pen', 'e', dice())).toBe(guarded)
  })

  it('once a turn: no second Bodyguard, and no switching to another ally', () => {
    const second = makeTestUnit({ id: 'cara', name: 'Cara', tile: { x: 1, y: 2 } })
    const guarded = bodyguardAlly(start([penelope, bran, second, far, bandit]), 'pen', 'bran', dice())
    expect(canBodyguard(guarded, her(guarded))).toBe(false)
    expect(noBodyguardReason(guarded, her(guarded))).toBe('Already guarding this turn')
    expect(bodyguardAlly(guarded, 'pen', 'cara', dice())).toBe(guarded)
  })

  it('not after a real smash (n: guard OR attack)', () => {
    const smashed = attackUnit(start(), 'pen', 'e', dice())
    expect(canBodyguard(smashed, her(smashed))).toBe(false)
  })

  it('not after she has attacked', () => {
    const attacked = start().units.map((one) => (one.id === 'pen' ? { ...one, splitTurn: { shot: false, slashed: false, stepsUsed: 0, attacked: true } } : one))
    const battle = start(attacked)
    expect(canBodyguard(battle, her(battle))).toBe(false)
    expect(noBodyguardReason(battle, her(battle))).toBe('Already attacked this turn')
  })

  it('refuses an ally who is not next to her', () => {
    expect(bodyguardAlly(start(), 'pen', 'far', dice())).toEqual(start())
  })

  it('her walk before it is locked in, and she can walk what is left after it (leaving his side breaks it)', () => {
    const walked = moveUnit(start(), 'pen', { x: 3, y: 3 })
    const guarded = bodyguardAlly(walked, 'pen', 'bran', dice())
    expect(her(guarded).guarding).toBe('bran')
    // She walked 2 of her 3 tiles; the last one takes her off his side.
    const away = moveUnit(guarded, 'pen', { x: 4, y: 3 })
    expect(her(away).tile).toEqual({ x: 4, y: 3 })
    expect(her(away).guarding).toBeUndefined()
    expect(unit(away, 'bran').guardedBy).toBeUndefined()
  })
})

describe('the guard ends at the start of your next turn', () => {
  it('both halves are gone, and she can guard again', () => {
    const next = startPlayerTurn(bodyguardAlly(start(), 'pen', 'bran', dice()))
    expect(her(next).guarding).toBeUndefined()
    expect(unit(next, 'bran').guardedBy).toBeUndefined()
    expect(canBodyguard(next, her(next))).toBe(true)
  })

  it('still covers the ally from poison at the start of that turn (it ticks first)', () => {
    const poisonedBran = { ...bran, poisonTurns: 2, hp: 20, maxHp: 20 }
    const guarded = bodyguardAlly(start([penelope, poisonedBran, far, bandit]), 'pen', 'bran', dice())
    const next = startPlayerTurn(guarded)
    expect(unit(next, 'bran').hp).toBe(20)
    expect(her(next).hp).toBeLessThan(penelope.hp)
    expect(next.log).toContain('Penelope takes the hit for Bran.')
  })
})

describe('the bodyguard battle action', () => {
  it('is a battle command that guards the ally it names', () => {
    expect(isBattleAction({ type: 'bodyguard', unit: 'pen', ally: 'bran', player: LOCAL_PLAYER })).toBe(true)
    const command = battleCommandOf({ type: 'bodyguard', unit: 'pen', ally: 'bran', player: LOCAL_PLAYER })
    expect(her(command!(start(), dice())).guarding).toBe('bran')
  })
})
