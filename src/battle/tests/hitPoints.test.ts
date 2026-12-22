import { describe, expect, it } from 'vitest'
import { withDamageTaken, withHealing } from '../hitPoints'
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
