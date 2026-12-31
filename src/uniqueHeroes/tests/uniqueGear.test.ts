import { describe, expect, it } from 'vitest'
import { UNIQUE_HEROES } from '../../config/uniqueHeroes'
import { WEAPONS } from '../../config/weapons'
import { attackPower, physicalDefense, weaponRules } from '../../gear/gear'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import {
  hasUniqueGear,
  topUniqueGearLevel,
  nextUniqueGearUpgrade,
  twinPistolsAttack,
  uniqueGearAttack,
  uniqueGearDefense,
  uniqueGearLevelOf,
  uniqueHeroOf,
  uniqueWeaponRules,
  uniqueGearLines,
} from '../uniqueGear'
import { NOELANI_PISTOLS } from './heroKits'

const noelani = UNIQUE_HEROES.noelani

/** Noelani as an adventurer at a gear level (left out: none saved yet, so level 1). */
const noelaniAt = (uniqueGearLevel?: number) => {
  return makeTestAdventurer({ uniqueHeroId: 'noelani', ...(uniqueGearLevel === undefined ? {} : { uniqueGearLevel }) })
}

describe('uniqueHeroOf', () => {
  it('finds the unique hero an adventurer is', () => {
    expect(uniqueHeroOf(noelaniAt())).toBe(noelani)
  })

  it('is null for an ordinary adventurer', () => {
    expect(uniqueHeroOf(makeTestAdventurer())).toBeNull()
    expect(hasUniqueGear(makeTestAdventurer())).toBe(false)
  })

  it('is null for an id this version does not know (an old or made-up save)', () => {
    expect(uniqueHeroOf(makeTestAdventurer({ uniqueHeroId: 'toString' as never }))).toBeNull()
  })
})

describe('uniqueGearLevelOf', () => {
  it('starts at level 1 when no level is saved', () => {
    expect(uniqueGearLevelOf(noelaniAt())).toBe(1)
  })

  it('keeps a saved level, but never below 1 or above the top level', () => {
    expect(uniqueGearLevelOf(noelaniAt(3))).toBe(3)
    expect(uniqueGearLevelOf(noelaniAt(0))).toBe(1)
    expect(uniqueGearLevelOf(noelaniAt(99))).toBe(topUniqueGearLevel(noelani))
  })

  it('has as many levels as the config lists', () => {
    expect(topUniqueGearLevel(noelani)).toBe(noelani.gearLevels.length)
  })
})

describe('the twin pistols', () => {
  it('hit 1.5 times as hard as a musket', () => {
    expect(twinPistolsAttack(noelani)).toBe(Math.round(WEAPONS.musket.bonus.attack * NOELANI_PISTOLS.musketDamageTimes))
  })

  it('add their attack and the gear level bonus to her attack', () => {
    expect(uniqueGearAttack(noelaniAt(1))).toBe(twinPistolsAttack(noelani) + noelani.gearLevels[0].attack)
    expect(uniqueGearAttack(noelaniAt(4))).toBe(twinPistolsAttack(noelani) + noelani.gearLevels[3].attack)
  })

  it('reach as far as the config says and use gunpowder', () => {
    const rules = uniqueWeaponRules(noelaniAt())
    expect(rules).toEqual({ range: NOELANI_PISTOLS.range, minRange: 1, ammo: { kind: 'gunpowder', perAttack: NOELANI_PISTOLS.gunpowderPerShot } })
  })

  it('belong to nobody else', () => {
    expect(uniqueGearAttack(makeTestAdventurer())).toBe(0)
    expect(uniqueGearDefense(makeTestAdventurer())).toBe(0)
    expect(uniqueWeaponRules(makeTestAdventurer())).toBeNull()
  })
})

describe('her outfit', () => {
  it('adds the gear level defense bonus', () => {
    expect(uniqueGearDefense(noelaniAt(1))).toBe(noelani.gearLevels[0].defense)
    expect(uniqueGearDefense(noelaniAt(5))).toBe(noelani.gearLevels[4].defense)
  })
})

describe('her battle numbers (worn gear)', () => {
  it('count the pistols and outfit in her attack and defense', () => {
    const hero = noelaniAt(3)
    expect(attackPower(hero)).toBe(hero.stats.strength + uniqueGearAttack(hero))
    expect(physicalDefense(hero)).toBe(hero.stats.toughness + uniqueGearDefense(hero))
  })

  it('give her the pistols\u2019 reach and gunpowder', () => {
    const rules = weaponRules(noelaniAt())
    expect(rules.range).toBe(NOELANI_PISTOLS.range)
    expect(rules.ammo).toEqual({ kind: 'gunpowder', perAttack: NOELANI_PISTOLS.gunpowderPerShot })
  })

  it('rise when her gear levels up', () => {
    expect(attackPower(noelaniAt(5))).toBeGreaterThan(attackPower(noelaniAt(1)))
    expect(physicalDefense(noelaniAt(5))).toBeGreaterThan(physicalDefense(noelaniAt(1)))
  })
})

describe('nextUniqueGearUpgrade', () => {
  it('offers the next level at its config price', () => {
    expect(nextUniqueGearUpgrade(noelaniAt(1))).toEqual({ level: 2, price: noelani.gearLevels[1].price })
    expect(nextUniqueGearUpgrade(noelaniAt(4))).toEqual({ level: 5, price: noelani.gearLevels[4].price })
  })

  it('offers nothing at the top level or for an ordinary adventurer', () => {
    expect(nextUniqueGearUpgrade(noelaniAt(5))).toBeNull()
    expect(nextUniqueGearUpgrade(makeTestAdventurer())).toBeNull()
  })

  it('costs more every level', () => {
    const prices = noelani.gearLevels.slice(1).map((level) => level.price)
    prices.slice(1).forEach((price, index) => expect(price).toBeGreaterThan(prices[index]))
  })
})

describe('uniqueGearLines', () => {
  it('names her pistols and outfit with their level and what they do', () => {
    const hero = noelaniAt(2)
    const lines = uniqueGearLines(hero)
    expect(lines).toEqual({
      weapon: { name: `${NOELANI_PISTOLS.name} (level 2)`, detail: `Attack +${uniqueGearAttack(hero)}, range ${NOELANI_PISTOLS.range}, ${NOELANI_PISTOLS.shotsPerTurn} shots a turn, uses gunpowder` },
      armor: { name: `${noelani.outfitName} (level 2)`, detail: `Defense +${uniqueGearDefense(hero)}` },
    })
  })

  it('is null for an ordinary adventurer', () => {
    expect(uniqueGearLines(makeTestAdventurer())).toBeNull()
  })
})
