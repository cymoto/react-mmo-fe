import { describe, expect, it } from 'vitest'
import {
  armorAgilityCost,
  EQUIP_SLOTS,
  GEAR,
  GEAR_IDS,
  gearInfo,
  gearPrice,
  isEquipSlot,
  isGearId,
  meetsNeeds,
  SECONDARY_IDS,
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

  it('SECONDARY_IDS lists exactly the items that go in the secondary slot, in the armory’s order', () => {
    expect(SECONDARY_IDS).toEqual(GEAR_IDS.filter((id) => gearInfo(id).slot === 'secondary'))
    expect(SECONDARY_IDS).toEqual(['parrying-knife', 'throwing-knives', 'hand-crossbow'])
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

  it('cloth like robes and the combat suit has no weight, so it costs no Agility', () => {
    expect(GEAR['cleric-robes'].weight).toBeUndefined()
    expect(GEAR['combat-suit'].weight).toBeUndefined()
  })
})

describe('weapons with special rules', () => {
  it('a dagger needs Agility', () => {
    expect(GEAR.dagger.needs.agility!).toBeGreaterThan(0)
  })

  it('a great axe needs a lot of Strength and does the most damage', () => {
    expect(GEAR['great-axe'].needs.strength!).toBeGreaterThanOrEqual(6)
    const weaponAttacks = GEAR_IDS.filter((id) => GEAR[id].slot === 'weapon').map((id) => gearInfo(id).bonus.attack ?? 0)
    expect(GEAR['great-axe'].bonus.attack).toBe(Math.max(...weaponAttacks))
  })

  it('a lance and shield can parry; a bow needs Agility; a musket needs Wisdom, reaches far and aims steadier standing still', () => {
    expect(GEAR['lance-and-shield'].parries).toBe(true)
    expect(GEAR['hunting-bow'].needs.agility!).toBeGreaterThan(0)
    expect(GEAR.musket.needs.wisdom!).toBeGreaterThan(0)
    expect(GEAR.musket.bracedAim).toBe(true)
    expect('cantMoveAndShoot' in GEAR.musket).toBe(false)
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
