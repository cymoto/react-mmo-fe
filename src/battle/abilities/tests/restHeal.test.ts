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
  // Rows: the siren's HP before a still turn, and what she heals to (never past 20, her most).
  it.each([
    { hp: 4, after: 9, gained: 5 },
    { hp: 18, after: 20, gained: 2 },
    { hp: 19, after: 20, gained: 1 },
  ])('heals a resting unit that stayed still all turn from $hp to $after HP, and the log says so', ({ hp, after, gained }) => {
    const rested = restInPlace(makeTestBattle([hero, siren({ hp })]), 'e1', still)
    expect(findUnit(rested, 'e1')!.hp).toBe(after)
    expect(rested.log).toContain(`Chaos siren rests (+${gained} HP).`)
  })

  // Rows: why nothing happens. restInPlace hands back the same battle, and canRestInPlace says no.
  it.each([
    { name: 'on a turn it walked', siren: {}, turn: { walked: true, attacked: false } },
    { name: 'on a turn it attacked', siren: {}, turn: { walked: false, attacked: true } },
    { name: 'for a unit without restHeals', siren: { restHeals: undefined }, turn: still },
    { name: 'at full HP', siren: { hp: 20 }, turn: still },
    { name: 'once fallen', siren: { hp: 0 }, turn: still },
  ])('does nothing $name', ({ siren: more, turn }) => {
    const battle = makeTestBattle([hero, siren(more)])
    expect(restInPlace(battle, 'e1', turn)).toBe(battle)
    expect(canRestInPlace(siren(more), turn)).toBe(false)
  })

  it('can rest after a still turn, hurt and standing', () => {
    expect(canRestInPlace(siren(), still)).toBe(true)
  })

  it('does nothing for a unit that is not in the battle', () => {
    const battle = makeTestBattle([hero, siren()])
    expect(restInPlace(battle, 'nobody', still)).toBe(battle)
  })
})
