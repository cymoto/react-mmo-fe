import { describe, expect, it } from 'vitest'
import { createNewGame } from './gameState'
import { armorAgilityCost, attackPower, effectiveStats, gearBonus, gearInfo, gearPrice, GEAR, GEAR_IDS, meetsNeeds, physicalDefense, type GearId } from './gear'
import { makeTestAdventurer } from './testAdventurer'

describe('the gear list', () => {
  it('has weapons and armor, and every item has a price above 0', () => {
    const slots = new Set(GEAR_IDS.map((id) => GEAR[id].slot))
    expect(slots).toEqual(new Set(['weapon', 'armor']))
    for (const id of GEAR_IDS) {
      expect(GEAR[id].price).toBeGreaterThan(0)
    }
  })
})

describe('meetsNeeds', () => {
  it('is true when every needed stat is high enough', () => {
    const strong = makeTestAdventurer({ stats: { ...makeTestAdventurer().stats, strength: 3 } })
    expect(meetsNeeds(strong, 'short-sword')).toBe(true)
  })

  it('is false when a needed stat is too low', () => {
    expect(meetsNeeds(makeTestAdventurer(), 'short-sword')).toBe(false)
  })

  it('is true for items that need nothing', () => {
    expect(meetsNeeds(makeTestAdventurer(), 'wooden-club')).toBe(true)
  })
})

describe('gearPrice', () => {
  it('is the listed price with no Charisma', () => {
    expect(gearPrice(createNewGame(0), 'short-sword')).toBe(GEAR['short-sword'].price)
  })

  it('takes the best Charisma discount off', () => {
    const charmer = makeTestAdventurer({ stats: { ...makeTestAdventurer().stats, charisma: 10 } })
    const game = { ...createNewGame(0), adventurers: [charmer] }
    expect(gearPrice(game, 'short-sword')).toBe(Math.round(GEAR['short-sword'].price * 0.9))
  })
})

describe('gearBonus', () => {
  it('adds up one kind of bonus from the weapon and the armor', () => {
    const adventurer = makeTestAdventurer({ gear: { weapon: 'oak-staff', armor: 'mage-robe' } })
    expect(gearBonus(adventurer, 'spellPower')).toBe(
      (GEAR['oak-staff'].bonus.spellPower ?? 0) + (GEAR['mage-robe'].bonus.spellPower ?? 0),
    )
  })

  it('is 0 with nothing equipped', () => {
    expect(gearBonus(makeTestAdventurer(), 'attack')).toBe(0)
  })
})

describe('physicalDefense', () => {
  it('is Toughness plus the armor bonus from gear', () => {
    const adventurer = makeTestAdventurer({
      stats: { ...makeTestAdventurer().stats, toughness: 4 },
      gear: { weapon: null, armor: 'padded-vest' },
    })
    expect(physicalDefense(adventurer)).toBe(4 + (GEAR['padded-vest'].bonus.armor ?? 0))
  })
})

describe('armor weights', () => {
  it('light, medium and heavy armor need more Toughness and Strength as they get heavier', () => {
    expect(GEAR['leather-armor'].weight).toBe('light')
    expect(GEAR['chain-mail'].weight).toBe('medium')
    expect(GEAR['plate-armor'].weight).toBe('heavy')
    const light = GEAR['leather-armor'].needs
    const medium = GEAR['chain-mail'].needs
    const heavy = GEAR['plate-armor'].needs
    expect(medium.toughness!).toBeGreaterThan(light.toughness!)
    expect(heavy.toughness!).toBeGreaterThan(medium.toughness!)
    expect(medium.strength!).toBeGreaterThan(light.strength!)
    expect(heavy.strength!).toBeGreaterThan(medium.strength!)
  })

  it('heavier armor takes more Agility away', () => {
    expect(armorAgilityCost('light')).toBeGreaterThan(0)
    expect(armorAgilityCost('medium')).toBeGreaterThan(armorAgilityCost('light'))
    expect(armorAgilityCost('heavy')).toBeGreaterThan(armorAgilityCost('medium'))
  })
})

describe('effectiveStats', () => {
  const base = makeTestAdventurer().stats

  it('takes the armor’s Agility cost off, never below 0', () => {
    const knight = makeTestAdventurer({ stats: { ...base, agility: 8 }, gear: { weapon: null, armor: 'plate-armor' } })
    expect(effectiveStats(knight).agility).toBe(8 - armorAgilityCost('heavy'))
    const clumsy = makeTestAdventurer({ stats: { ...base, agility: 1 }, gear: { weapon: null, armor: 'plate-armor' } })
    expect(effectiveStats(clumsy).agility).toBe(0)
  })

  it('robes and the combat suit raise a stat: cleric robes Faith, scholar robes Intelligence, combat suit Agility', () => {
    const wearing = (armor: GearId) => effectiveStats(makeTestAdventurer({ gear: { weapon: null, armor } }))
    expect(wearing('cleric-robes').faith).toBeGreaterThan(base.faith)
    expect(wearing('scholar-robes').intelligence).toBeGreaterThan(base.intelligence)
    expect(wearing('combat-suit').agility).toBeGreaterThan(base.agility)
  })

  it('cloth like robes and the combat suit costs no Agility', () => {
    expect(GEAR['cleric-robes'].weight).toBeUndefined()
    expect(GEAR['combat-suit'].weight).toBeUndefined()
  })
})

describe('weapons with special rules', () => {
  it('a dagger needs Agility and hits harder with more Agility, not Strength', () => {
    expect(GEAR.dagger.needs.agility!).toBeGreaterThan(0)
    const nimble = makeTestAdventurer({ stats: { ...makeTestAdventurer().stats, agility: 6, strength: 1 }, gear: { weapon: 'dagger', armor: null } })
    expect(attackPower(nimble)).toBe(6 + (GEAR.dagger.bonus.attack ?? 0))
    const swordsman = makeTestAdventurer({ stats: { ...makeTestAdventurer().stats, agility: 6, strength: 4 }, gear: { weapon: 'short-sword', armor: null } })
    expect(attackPower(swordsman)).toBe(4 + (GEAR['short-sword'].bonus.attack ?? 0))
  })

  it('a great axe needs a lot of Strength and does the most damage', () => {
    expect(GEAR["great-axe"].needs.strength!).toBeGreaterThanOrEqual(6)
    const weaponAttacks = GEAR_IDS.filter((id) => GEAR[id].slot === 'weapon').map((id) => gearInfo(id).bonus.attack ?? 0)
    expect(GEAR['great-axe'].bonus.attack).toBe(Math.max(...weaponAttacks))
  })

  it('a sword and shield can parry; a bow needs Agility; a rifle needs Wisdom, reaches far and can’t move and shoot', () => {
    expect(GEAR['sword-and-shield'].parries).toBe(true)
    expect(GEAR["hunting-bow"].needs.agility!).toBeGreaterThan(0)
    expect(GEAR.rifle.needs.wisdom!).toBeGreaterThan(0)
    expect(GEAR.rifle.cantMoveAndShoot).toBe(true)
    expect(GEAR.rifle.range!).toBeGreaterThan(GEAR['hunting-bow'].range ?? 1)
  })
})
