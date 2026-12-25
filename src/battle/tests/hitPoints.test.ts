import { describe, expect, it } from 'vitest'
import { isHurtButStanding, shareOfMostHp, withDamageTaken, withHealing } from '../hitPoints'
import { makeTestUnit } from './testUnit'

const hurt = makeTestUnit({ hp: 10, maxHp: 20 })

describe('withDamageTaken', () => {
  it('takes the damage off, never going below 0', () => {
    expect(withDamageTaken(hurt, 4).hp).toBe(6)
    expect(withDamageTaken(hurt, 50).hp).toBe(0)
  })
})

describe('withHealing', () => {
  it('gives the HP back, never going above the most HP', () => {
    expect(withHealing(hurt, 4).hp).toBe(14)
    expect(withHealing(hurt, 50).hp).toBe(20)
  })

  it('changes nothing but HP, and leaves the unit passed in as it was', () => {
    const healed = withHealing(hurt, 1)
    expect({ ...healed, hp: hurt.hp }).toEqual(hurt)
    expect(hurt.hp).toBe(10)
  })
})

describe('shareOfMostHp', () => {
  it('is that share of the most HP, rounded, and never less than 1', () => {
    expect(shareOfMostHp(20, 0.25)).toBe(5)
    expect(shareOfMostHp(25, 0.1)).toBe(3)
    expect(shareOfMostHp(24, 0.1)).toBe(2)
    expect(shareOfMostHp(2, 0.1)).toBe(1)
  })
})

describe('isHurtButStanding', () => {
  it('is true only for a unit that has lost some HP but not all of it', () => {
    expect(isHurtButStanding(hurt)).toBe(true)
    expect(isHurtButStanding({ ...hurt, hp: 20 })).toBe(false)
    expect(isHurtButStanding({ ...hurt, hp: 0 })).toBe(false)
  })
})

describe('counting hits on the convoy cart', () => {
  const cart = makeTestUnit({ id: 'cart', structure: 'cart', hp: 60, maxHp: 60 })

  it('a cart counts every hit that does damage (each one loses some of its load, see fightBattles.ts)', () => {
    const once = withDamageTaken(cart, 4)
    expect(once.hitsTaken).toBe(1)
    expect(withDamageTaken(once, 2).hitsTaken).toBe(2)
    expect(withDamageTaken(cart, 0).hitsTaken ?? 0).toBe(0)
  })

  it('nobody else counts hits', () => {
    expect(withDamageTaken(makeTestUnit({ hp: 10 }), 3).hitsTaken).toBeUndefined()
  })
})
