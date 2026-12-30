import { describe, expect, it } from 'vitest'
import { GEAR_IDS, type GearId } from '../gear'
import { gearInSection, gearSection, spellsOfSchool } from '../storeSections'

describe('gearSection', () => {
  // Weapons that hit from further than next to you go under ranged; every other weapon
  // (staffs, maces and the old secondary weapons included) under melee; armor, robes and the
  // combat suit under armor.
  it.each<[GearId, string]>([
    ['hunting-bow', 'ranged'],
    ['musket', 'ranged'],
    ['hand-crossbow', 'ranged'],
    ['throwing-knives', 'ranged'],
    ['dagger', 'melee'],
    ['great-axe', 'melee'],
    ['oak-staff', 'melee'],
    ['parrying-knife', 'melee'],
    ['plate-armor', 'armor'],
    ['cleric-robes', 'armor'],
    ['combat-suit', 'armor'],
  ])('puts %s under %s', (id, section) => {
    expect(gearSection(id)).toBe(section)
  })
})

describe('gearInSection', () => {
  it('keeps the armory order inside each section, and every item lands in one', () => {
    expect(gearInSection('ranged')).toEqual(['hunting-bow', 'musket', 'mortar', 'throwing-knives', 'hand-crossbow'])
    const all = [...gearInSection('melee'), ...gearInSection('ranged'), ...gearInSection('armor')]
    expect([...all].sort()).toEqual([...GEAR_IDS].sort())
  })
})

describe('spellsOfSchool', () => {
  it('splits spells (sold at the magic academy) from miracles (sold at the temple)', () => {
    expect(spellsOfSchool('spell')).toEqual(['firebolt', 'fireball', 'lightning-bolt', 'ice-wall'])
    expect(spellsOfSchool('miracle')).toEqual(['heal', 'greater-heal', 'revive', 'determination', 'haste', 'barrier'])
  })
})
