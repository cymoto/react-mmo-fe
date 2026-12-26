import { describe, expect, it } from 'vitest'
import {
  armorAgilityCost,
  attackPower,
  attackStatOf,
  effectiveStats,
  equippedItems,
  gearBonus,
  GEAR,
  physicalDefense,
  weaponRules,
  wornItems,
  type GearId,
} from '../gear'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'

describe('gearBonus', () => {
  it('adds up one kind of bonus from the weapon and the armor', () => {
    const adventurer = makeTestAdventurer({ gear: { weapon: 'oak-staff', armor: 'mage-robe' } })
    expect(gearBonus(adventurer, 'spellPower')).toBe(
      (GEAR['oak-staff'].bonus.spellPower ?? 0) + (GEAR['mage-robe'].bonus.spellPower ?? 0),
    )
  })

  it('counts a tiered item\'s bigger bonus', () => {
    const adventurer = makeTestAdventurer({ gear: { weapon: 'oak-staff@silver', armor: 'mage-robe@bronze' } })
    expect(gearBonus(adventurer, 'spellPower')).toBe(
      (GEAR['oak-staff'].bonus.spellPower ?? 0) + 2 + (GEAR['mage-robe'].bonus.spellPower ?? 0) + 1,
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
    const robed = makeTestAdventurer({ stats: { ...base, agility: 3 }, gear: { weapon: null, armor: 'cleric-robes' } })
    expect(effectiveStats(robed).agility).toBe(3)
  })
})

describe('attackPower', () => {
  it('is just Strength bare-handed', () => {
    expect(attackPower(makeTestAdventurer({ stats: { ...makeTestAdventurer().stats, strength: 5 } }))).toBe(5)
  })

  it('a dagger hits harder with more Agility, not Strength', () => {
    const nimble = makeTestAdventurer({ stats: { ...makeTestAdventurer().stats, agility: 6, strength: 1 }, gear: { weapon: 'dagger', armor: null } })
    expect(attackPower(nimble)).toBe(6 + (GEAR.dagger.bonus.attack ?? 0))
    const swordsman = makeTestAdventurer({ stats: { ...makeTestAdventurer().stats, agility: 6, strength: 4 }, gear: { weapon: 'short-sword', armor: null } })
    expect(attackPower(swordsman)).toBe(4 + (GEAR['short-sword'].bonus.attack ?? 0))
  })
})

describe('equippedItems and wornItems', () => {
  const kitted = makeTestAdventurer({ gear: { weapon: 'short-sword', armor: 'padded-vest' } })

  it('both list the weapon then the armor (everyone carries one weapon, so all of it counts)', () => {
    expect(equippedItems(kitted)).toEqual(['short-sword', 'padded-vest'])
    expect(wornItems(kitted)).toEqual(['short-sword', 'padded-vest'])
  })

  it('both skip empty slots', () => {
    const armorOnly = makeTestAdventurer({ gear: { weapon: null, armor: 'padded-vest' } })
    expect(equippedItems(armorOnly)).toEqual(['padded-vest'])
    expect(wornItems(armorOnly)).toEqual(['padded-vest'])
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
    const plain = { range: 1, minRange: 1, parries: false, counters: false, cantMoveAndShoot: false, arcs: false, noDodge: false, focus: null, ammo: null }
    expect(holding(null)).toEqual(plain)
    expect(holding('great-axe')).toEqual(plain)
    // A short sword is light, so it counter attacks (see counterAttack.ts).
    expect(holding('short-sword')).toEqual({ ...plain, counters: true })
  })

  it('a musket reaches far, uses gunpowder, and can move and shoot', () => {
    expect(holding('musket')).toMatchObject({ range: 4, cantMoveAndShoot: false, ammo: { kind: 'gunpowder', perAttack: 1 } })
  })

  it('a lance and shield (and a parrying knife) can parry, but hit only next to you', () => {
    expect(holding('lance-and-shield')).toMatchObject({ range: 1, parries: true, ammo: null })
    expect(holding('parrying-knife')).toMatchObject({ range: 1, parries: true })
  })

  it('a bow and a hand crossbow use an arrow per attack and can move and shoot', () => {
    expect(holding('hunting-bow')).toMatchObject({ range: 2, cantMoveAndShoot: false, ammo: { kind: 'arrows', perAttack: 1 } })
    expect(holding('hand-crossbow')).toMatchObject({ range: 3, ammo: { kind: 'arrows', perAttack: 1 } })
  })

  it('a great hammer hits next to you and never parries', () => {
    expect(holding('great-hammer')).toMatchObject({ range: 1, parries: false, counters: false })
  })

  it('a mortar can’t hit close up, fires over mountains and stops its holder dodging', () => {
    expect(holding('mortar')).toMatchObject({ range: 10, minRange: 2, arcs: true, noDodge: true, cantMoveAndShoot: true })
  })
})

describe('effectiveStats with more than one item', () => {
  it('counts the weapon and the armor', () => {
    const base = makeTestAdventurer().stats
    const adventurer = makeTestAdventurer({
      stats: { ...base, agility: 5 },
      gear: { weapon: 'dagger', armor: 'combat-suit' },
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

describe('weaponRules focus', () => {
  const holding = (weapon: GearId | null) => weaponRules(makeTestAdventurer({ gear: { weapon, armor: null } }))

  it('the oak staff powers spells and the holy mace powers miracles', () => {
    expect(holding('oak-staff').focus).toBe('spell')
    expect(holding('holy-mace').focus).toBe('miracle')
    expect(holding('short-sword').focus).toBeNull()
  })
})
