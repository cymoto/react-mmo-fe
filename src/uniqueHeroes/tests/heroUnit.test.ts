import { describe, expect, it } from 'vitest'
import { WEAPONS } from '../../config/weapons'
import { unitFromAdventurer } from '../../battle/party/adventurerUnit'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { UNIQUE_HEROES } from '../../config/uniqueHeroes'
import { clubAttack, fistAttack, pistolAttack } from '../heroUnit'
import { newUniqueAdventurer } from '../uniqueHeroes'
import { twinPistolsAttack } from '../uniqueGear'
import { NOELANI_PISTOLS, PENELOPE_CLUB, VAIRESS_FISTS } from './heroKits'
import { moveRangeFor } from '../../battle/units'

const tile = { x: 0, y: 0 }

describe('a unique hero’s battle unit', () => {
  it('carries the unique hero id, so combat can find her abilities', () => {
    const unit = unitFromAdventurer(newUniqueAdventurer('noelani'), 20, {}, tile)
    expect(unit.uniqueHeroId).toBe('noelani')
  })

  it('has her twin pistols’ numbers: range 5, gunpowder each shot, no parry or counter', () => {
    const unit = unitFromAdventurer(newUniqueAdventurer('noelani'), 20, {}, tile)
    expect(unit.attackRange).toBe(NOELANI_PISTOLS.range)
    expect(unit.ammo).toEqual({ kind: 'gunpowder', perAttack: NOELANI_PISTOLS.gunpowderPerShot })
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

  it('adds her gear level’s attack and defense (pistols and outfit at level 3)', () => {
    const noelani = UNIQUE_HEROES.noelani
    const hero = makeTestAdventurer({ name: 'Noelani', stats: noelani.stats, uniqueHeroId: 'noelani', uniqueGearLevel: 3 })
    const unit = unitFromAdventurer(hero, 20, {}, tile)
    expect(unit.attack).toBe(noelani.stats.strength + twinPistolsAttack(noelani) + noelani.gearLevels[2].attack)
    expect(unit.defense).toBe(noelani.stats.toughness + noelani.gearLevels[2].defense)
  })

  it('leaves everyone else’s unit as it was, with no unique hero id', () => {
    expect(unitFromAdventurer(makeTestAdventurer(), 10, {}, tile).uniqueHeroId).toBeUndefined()
  })
})

describe('Vairess’s battle unit (fists, flying and Fae talents)', () => {
  const vairess = newUniqueAdventurer('vairess')
  const unit = unitFromAdventurer(vairess, 20, {}, tile)

  it('punches the next tile with Agility plus her gauntlets, and uses no ammo', () => {
    expect(unit).toMatchObject({ uniqueHeroId: 'vairess', weapon: null, attackRange: 1, minAttackRange: 1, ammo: null })
    expect(unit.attack).toBe(vairess.stats.agility + VAIRESS_FISTS.attackBonus)
    expect(fistAttack('vairess', vairess.stats)).toBe(unit.attack)
  })

  it('can’t parry but counter attacks in melee (n)', () => {
    expect(unit.canParry).toBe(false)
    expect(unit.counterAttack).toBe(true)
  })

  it('flies over lakes and mountains like a drake (n)', () => {
    expect(unit.flies).toBe(true)
  })

  it('carries her Fae talents, a copy of the config’s list, and learns no spells', () => {
    expect(unit.talents).toEqual(UNIQUE_HEROES.vairess.talents)
    expect(unit.talents).not.toBe(UNIQUE_HEROES.vairess.talents)
    expect(unit.spells).toEqual([])
  })

  it('leaves Noelani without flying or talents', () => {
    const noelani = unitFromAdventurer(newUniqueAdventurer('noelani'), 20, {}, tile)
    expect(noelani.flies).toBeUndefined()
    expect(noelani.talents).toBeUndefined()
  })
})

describe('Penelope’s battle unit (her spiked club)', () => {
  const penelope = newUniqueAdventurer('penelope')
  const unit = unitFromAdventurer(penelope, 40, {}, tile)

  it('smashes the next tile with Strength plus her club (n: +14), and uses no ammo', () => {
    expect(unit).toMatchObject({ uniqueHeroId: 'penelope', weapon: null, attackRange: 1, minAttackRange: 1, ammo: null })
    expect(unit.attack).toBe(penelope.stats.strength + PENELOPE_CLUB.attackBonus)
    expect(clubAttack('penelope', penelope.stats)).toBe(unit.attack)
  })

  it('can’t parry and doesn’t counter attack (n)', () => {
    expect(unit.canParry).toBe(false)
    expect(unit.counterAttack).toBe(false)
  })

  it('moves 1 tile less than other heroes with her Agility (n: moveBonus -1)', () => {
    expect(unit.moveRange).toBe(moveRangeFor(penelope.stats.agility) - 1)
  })

  it('never moves less than 1 tile, whatever the bonus', () => {
    expect(unitFromAdventurer(penelope, 40, { agility: -10 }, tile).moveRange).toBeGreaterThanOrEqual(1)
  })

  it('leaves the other unique heroes’ move as it was', () => {
    const noelani = newUniqueAdventurer('noelani')
    expect(unitFromAdventurer(noelani, 20, {}, tile).moveRange).toBe(moveRangeFor(noelani.stats.agility))
  })
})
