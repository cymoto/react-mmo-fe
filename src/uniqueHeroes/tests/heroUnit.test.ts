import { describe, expect, it } from 'vitest'
import { UNIQUE_HEROES } from '../../config/uniqueHeroes'
import { WEAPONS } from '../../config/weapons'
import { unitFromAdventurer } from '../../battle/party/adventurerUnit'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { pistolAttack } from '../heroUnit'
import { newUniqueAdventurer } from '../uniqueHeroes'

const tile = { x: 0, y: 0 }

describe('a unique hero’s battle unit', () => {
  it('carries the unique hero id, so combat can find her abilities', () => {
    const unit = unitFromAdventurer(newUniqueAdventurer('noelani'), 20, {}, tile)
    expect(unit.uniqueHeroId).toBe('noelani')
  })

  it('has her twin pistols’ numbers: range 5, gunpowder each shot, no parry or counter', () => {
    const unit = unitFromAdventurer(newUniqueAdventurer('noelani'), 20, {}, tile)
    expect(unit.attackRange).toBe(UNIQUE_HEROES.noelani.pistols.range)
    expect(unit.ammo).toEqual({ kind: 'gunpowder', perAttack: UNIQUE_HEROES.noelani.pistols.gunpowderPerShot })
    expect(unit.canParry).toBe(false)
    expect(unit.counterAttack).toBe(false)
    expect(unit.weapon).toBeNull()
  })

  it('hits like a musket holder with 1.5 times the musket’s attack bonus (n)', () => {
    const noelani = newUniqueAdventurer('noelani')
    const expected = noelani.stats.strength + Math.round(WEAPONS.musket.bonus.attack * 1.5)
    expect(pistolAttack('noelani', noelani.stats)).toBe(expected)
    expect(unitFromAdventurer(noelani, 20, {}, tile).attack).toBe(expected)
  })

  it('uses this fight’s stat changes too', () => {
    const unit = unitFromAdventurer(newUniqueAdventurer('noelani'), 20, { strength: 2 }, tile)
    expect(unit.attack).toBe(pistolAttack('noelani', { ...newUniqueAdventurer('noelani').stats, strength: 5 }))
  })

  it('leaves everyone else’s unit as it was, with no unique hero id', () => {
    expect(unitFromAdventurer(makeTestAdventurer(), 10, {}, tile).uniqueHeroId).toBeUndefined()
  })
})
