import { describe, expect, it } from 'vitest'
import {
  armorAgilityCost,
  attackPower,
  attackStatOf,
  describeBonus,
  effectiveStats,
  EQUIP_SLOTS,
  equippedItems,
  gearBonus,
  gearInfo,
  gearPrice,
  GEAR,
  GEAR_IDS,
  isEquipSlot,
  isGearId,
  meetsNeeds,
  physicalDefense,
  weaponRules,
  withSwappedWeapons,
  wornItems,
  type GearId,
} from '../gear'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'

describe('the gear list', () => {
  it('has weapons, secondary weapons and armor, and every item has a price above 0', () => {
    const slots = new Set(GEAR_IDS.map((id) => GEAR[id].slot))
    expect(slots).toEqual(new Set(['weapon', 'secondary', 'armor']))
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
  it('is the listed price', () => {
    expect(gearPrice('short-sword')).toBe(GEAR['short-sword'].price)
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

  it('a lance and shield can parry; a bow needs Agility; a musket needs Wisdom, reaches far and can’t move and shoot', () => {
    expect(GEAR['lance-and-shield'].parries).toBe(true)
    expect(GEAR["hunting-bow"].needs.agility!).toBeGreaterThan(0)
    expect(GEAR.musket.needs.wisdom!).toBeGreaterThan(0)
    expect(GEAR.musket.cantMoveAndShoot).toBe(true)
    expect(GEAR.musket.range!).toBeGreaterThan(GEAR['hunting-bow'].range ?? 1)
  })
})

describe('isGearId and isEquipSlot', () => {
  it('know the real items and slots, and turn away anything else', () => {
    expect(isGearId('short-sword')).toBe(true)
    expect(isGearId('laser-sword')).toBe(false)
    expect(EQUIP_SLOTS).toEqual(['weapon', 'armor', 'secondary'])
    for (const slot of EQUIP_SLOTS) expect(isEquipSlot(slot)).toBe(true)
    expect(isEquipSlot('hat')).toBe(false)
  })
})

describe('equippedItems and wornItems', () => {
  const kitted = makeTestAdventurer({ gear: { weapon: 'short-sword', armor: 'padded-vest', secondary: 'parrying-knife' } })

  it('equippedItems lists every filled slot, the secondary weapon too', () => {
    expect(equippedItems(kitted)).toEqual(['short-sword', 'padded-vest', 'parrying-knife'])
  })

  it('wornItems leaves out the secondary weapon, because it does nothing until switched to', () => {
    expect(wornItems(kitted)).toEqual(['short-sword', 'padded-vest'])
  })

  it('both skip empty slots, and a missing secondary slot (from an old save) counts as empty', () => {
    const armorOnly = makeTestAdventurer({ gear: { weapon: null, armor: 'padded-vest' } })
    expect(equippedItems(armorOnly)).toEqual(['padded-vest'])
    expect(wornItems(armorOnly)).toEqual(['padded-vest'])
  })
})

describe('withSwappedWeapons', () => {
  it('swaps the main and secondary weapons and keeps the armor', () => {
    const adventurer = makeTestAdventurer({ gear: { weapon: 'short-sword', armor: 'padded-vest', secondary: 'hand-crossbow' } })
    expect(withSwappedWeapons(adventurer).gear).toEqual({ weapon: 'hand-crossbow', armor: 'padded-vest', secondary: 'short-sword' })
  })

  it('leaves the main slot empty when there is no secondary weapon', () => {
    const adventurer = makeTestAdventurer({ gear: { weapon: 'short-sword', armor: null } })
    expect(withSwappedWeapons(adventurer).gear).toMatchObject({ weapon: null, secondary: 'short-sword' })
  })
})

describe('attackStatOf', () => {
  it('is Strength bare-handed and with most weapons', () => {
    expect(attackStatOf(makeTestAdventurer())).toBe('strength')
    expect(attackStatOf(makeTestAdventurer({ gear: { weapon: 'short-sword', armor: null } }))).toBe('strength')
  })

  it('is the weapon’s own stat when it has one: Agility for a dagger, Wisdom for a mortar', () => {
    expect(attackStatOf(makeTestAdventurer({ gear: { weapon: 'dagger', armor: null } }))).toBe('agility')
    expect(attackStatOf(makeTestAdventurer({ gear: { weapon: 'mortar', armor: null } }))).toBe('wisdom')
  })
})

describe('weaponRules', () => {
  const holding = (weapon: GearId | null) => weaponRules(makeTestAdventurer({ gear: { weapon, armor: null } }))

  it('bare hands and plain weapons hit next to you, with no special rules', () => {
    const plain = { range: 1, minRange: 1, parries: false, cantMoveAndShoot: false, arcs: false, noDodge: false, ammo: null }
    expect(holding(null)).toEqual(plain)
    expect(holding('short-sword')).toEqual(plain)
  })

  it('a musket reaches far, uses gunpowder and can’t move and shoot', () => {
    expect(holding('musket')).toMatchObject({ range: 4, cantMoveAndShoot: true, ammo: { kind: 'gunpowder', perAttack: 1 } })
  })

  it('a mortar can’t hit close up, fires over mountains and stops its holder dodging', () => {
    expect(holding('mortar')).toMatchObject({ range: 10, minRange: 5, arcs: true, noDodge: true, cantMoveAndShoot: true })
  })
})

describe('effectiveStats with more than one item', () => {
  it('counts the armor but not the secondary weapon', () => {
    const base = makeTestAdventurer().stats
    const adventurer = makeTestAdventurer({
      stats: { ...base, agility: 5 },
      gear: { weapon: 'dagger', armor: 'combat-suit', secondary: 'parrying-knife' },
    })
    // The combat suit raises Agility by 2 and is cloth, so it costs none.
    expect(effectiveStats(adventurer)).toEqual({ ...base, agility: 7 })
  })

  it('does not change the adventurer’s own stats', () => {
    const knight = makeTestAdventurer({ gear: { weapon: null, armor: 'plate-armor' } })
    effectiveStats(knight)
    expect(knight.stats.agility).toBe(1)
  })
})

describe('describeBonus', () => {
  // These lines are shown on screen in the armory, the Info tab and the battle popup.
  it('lists the bonuses, then stat bonuses, then special rules', () => {
    expect(describeBonus('wooden-club')).toBe('+1 attack')
    expect(describeBonus('cleric-robes')).toBe('+1 armor, +2 Faith')
    expect(describeBonus('plate-armor')).toBe('+7 armor, heavy armor, -5 Agility')
    expect(describeBonus('lance-and-shield')).toBe('+3 attack, +1 armor, can parry')
  })

  it('describes reach and ammo, with "arrow" for one and the same word for any gunpowder', () => {
    expect(describeBonus('hunting-bow')).toBe('+3 attack, range 2, uses 1 arrow per attack')
    expect(describeBonus('musket')).toBe("+6 attack, range 4, can't move and shoot, uses 1 gunpowder per attack")
    expect(describeBonus('mortar')).toBe(
      "+7 attack, hits with Wisdom, range 5 to 10, fires over mountains, can't move and shoot, no dodging while held, uses 5 gunpowder per attack",
    )
  })

  it('says which stat a weapon hits with when it isn’t Strength', () => {
    expect(describeBonus('dagger')).toBe('+2 attack, hits with Agility')
  })
})
