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
  itemsInTier,
  baseGearId,
  gearTier,
  gearInTier,
  meetsNeeds,
  type GearId,
} from '../gear'
import { compareMoney, toMoney, tierValue } from '../../economy/money'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'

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
  it('is the listed price', () => {
    expect(gearPrice('short-sword')).toBe(toMoney(GEAR['short-sword'].price))
  })

  it('counts a tiered item\'s price in the tier\'s own money', () => {
    expect(gearPrice('plate-armor@sapphire')).toBe(toMoney(GEAR['plate-armor'].price) * tierValue('sapphire'))
  })
})

describe('tiered gear', () => {
  it('knows tiered ids, but clubs only come in copper', () => {
    expect(isGearId('short-sword@gold')).toBe(true)
    expect(isGearId('plate-armor@redDiamond')).toBe(true)
    expect(isGearId('short-sword@cheese')).toBe(false)
    expect(isGearId('laser-sword@gold')).toBe(false)
    expect(isGearId('wooden-club@gold')).toBe(false)
  })

  it('looks up a tiered item with its tier\'s name and numbers', () => {
    const info = gearInfo('short-sword@gold')
    expect(info.name).toBe('Gold short sword')
    expect(info.bonus.attack).toBe((GEAR['short-sword'].bonus.attack ?? 0) + 3)
    expect(info.needs.strength).toBe((GEAR['short-sword'].needs.strength ?? 0) + 3)
    expect(info.slot).toBe('weapon')
  })

  it('reads the plain id and the tier back out of an id', () => {
    expect(baseGearId('plate-armor@sapphire')).toBe('plate-armor')
    expect(gearTier('plate-armor@sapphire')).toBe('sapphire')
    expect(gearTier('plate-armor')).toBe('copper')
    expect(gearInTier('plate-armor', 'copper')).toBe('plate-armor')
  })

  it('lists the items of a tier, leaving out clubs above copper', () => {
    expect(itemsInTier(['wooden-club', 'dagger'], 'copper')).toEqual(['wooden-club', 'dagger'])
    expect(itemsInTier(['wooden-club', 'dagger'], 'gold')).toEqual(['dagger@gold'])
  })

  it('needs more stats for a higher tier', () => {
    const strength5 = makeTestAdventurer({ stats: { ...makeTestAdventurer().stats, strength: 5 } })
    expect(meetsNeeds(strength5, 'short-sword@silver')).toBe(true)
    expect(meetsNeeds(strength5, 'short-sword@gold')).toBe(false)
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

  it('a great axe needs a lot of Strength and does the most damage of any weapon but the great hammer', () => {
    expect(GEAR['great-axe'].needs.strength!).toBeGreaterThanOrEqual(6)
    const weaponAttacks = otherWeapons('great-hammer').map((id) => gearInfo(id).bonus.attack ?? 0)
    expect(GEAR['great-axe'].bonus.attack).toBe(Math.max(...weaponAttacks))
  })

  it('a great hammer needs far more Strength than any other weapon, does the most damage, costs the most, and can’t parry', () => {
    const hammer = gearInfo('great-hammer')
    const others = otherWeapons('great-hammer')
    expect(hammer.needs.strength!).toBeGreaterThan(Math.max(...others.map((id) => gearInfo(id).needs.strength ?? 0)))
    expect(hammer.bonus.attack!).toBeGreaterThan(Math.max(...others.map((id) => gearInfo(id).bonus.attack ?? 0)))
    for (const id of others) expect(compareMoney(hammer.price, gearInfo(id).price)).toBe(1)
    expect(hammer.cantParry).toBe(true)
    expect(hammer.strikeDifficulty).toBe('brutal')
    expect(hammer.range ?? 1).toBe(1)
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
    expect(EQUIP_SLOTS).toEqual(['weapon', 'armor'])
    for (const slot of EQUIP_SLOTS) expect(isEquipSlot(slot)).toBe(true)
    expect(isEquipSlot('hat')).toBe(false)
  })
})

/** Every weapon id except the one given. */
function otherWeapons(except: GearId): GearId[] {
  return GEAR_IDS.filter((id) => GEAR[id].slot === 'weapon' && id !== except)
}
