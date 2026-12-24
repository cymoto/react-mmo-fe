/**
 * Resting in place (the chaos siren): at the end of a turn on which she neither walked nor
 * attacked, she gets back REST_HEAL_SHARE of her most HP.
 */
import { describe, expect, it } from 'vitest'
import { REST_HEAL_SHARE } from '../../../config/restHeal'
import { findUnit } from '../../battleState'
import { canRestInPlace, restHealAmount, restInPlace } from '../restHeal'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const hero = makeTestUnit({ id: 'a1', name: 'Mira', tile: { x: 0, y: 0 } })
const siren = (more = {}) =>
  makeTestUnit({ id: 'e1', side: 'enemy', name: 'Chaos siren', tile: { x: 7, y: 5 }, hp: 4, maxHp: 20, restHeals: true, ...more })
const still = { walked: false, attacked: false }

describe('restHealAmount', () => {
  it('is a quarter of the most HP (REST_HEAL_SHARE), rounded', () => {
    expect(REST_HEAL_SHARE).toBe(0.25)
    expect(restHealAmount(20)).toBe(5)
    expect(restHealAmount(14)).toBe(4)
  })

  it('is always at least 1', () => {
    expect(restHealAmount(2)).toBe(1)
  })
})

describe('restInPlace', () => {
  it('heals a unit that rests and stayed still all turn, and the log says so', () => {
    const after = restInPlace(makeTestBattle([hero, siren()]), 'e1', still)
    expect(findUnit(after, 'e1')!.hp).toBe(9)
    expect(after.log).toContain('Chaos siren rests (+5 HP).')
  })

  it('does nothing on a turn it walked', () => {
    const battle = makeTestBattle([hero, siren()])
    expect(restInPlace(battle, 'e1', { walked: true, attacked: false })).toBe(battle)
  })

  it('does nothing on a turn it attacked', () => {
    const battle = makeTestBattle([hero, siren()])
    expect(restInPlace(battle, 'e1', { walked: false, attacked: true })).toBe(battle)
  })

  it('does nothing for a unit without restHeals', () => {
    const battle = makeTestBattle([hero, siren({ restHeals: undefined })])
    expect(restInPlace(battle, 'e1', still)).toBe(battle)
  })

  it('does nothing at full HP or once fallen', () => {
    const full = makeTestBattle([hero, siren({ hp: 20 })])
    expect(restInPlace(full, 'e1', still)).toBe(full)
    const fallen = makeTestBattle([hero, siren({ hp: 0 })])
    expect(restInPlace(fallen, 'e1', still)).toBe(fallen)
  })

  it('never goes above the most HP', () => {
    const after = restInPlace(makeTestBattle([hero, siren({ hp: 18 })]), 'e1', still)
    expect(findUnit(after, 'e1')!.hp).toBe(20)
    expect(after.log).toContain('Chaos siren rests (+2 HP).')
  })
})

describe('restHeal edge cases', () => {
  it('canRestInPlace needs restHeals, a hurt standing unit, and a still turn', () => {
    expect(canRestInPlace(siren(), still)).toBe(true)
    expect(canRestInPlace(siren(), { walked: true, attacked: true })).toBe(false)
    expect(canRestInPlace(siren({ hp: 20 }), still)).toBe(false)
    expect(canRestInPlace(siren({ hp: 0 }), still)).toBe(false)
    expect(canRestInPlace(siren({ restHeals: false }), still)).toBe(false)
  })

  it('heals just the 1 HP missing at 1 below the most', () => {
    const after = restInPlace(makeTestBattle([hero, siren({ hp: 19 })]), 'e1', still)
    expect(findUnit(after, 'e1')!.hp).toBe(20)
    expect(after.log).toContain('Chaos siren rests (+1 HP).')
  })

  it('does nothing for a unit that is not in the battle', () => {
    const battle = makeTestBattle([hero, siren()])
    expect(restInPlace(battle, 'nobody', still)).toBe(battle)
  })
})
