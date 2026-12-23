import { describe, expect, it } from 'vitest'
import { GEAR_IDS } from '../gear'
import { gearInSection, gearSection, spellsOfSchool } from '../storeSections'

describe('gearSection', () => {
  it('puts weapons that hit from further than next to you under ranged', () => {
    expect(gearSection('hunting-bow')).toBe('ranged')
    expect(gearSection('musket')).toBe('ranged')
    // The old secondary weapons are sorted like any other weapon now.
    expect(gearSection('hand-crossbow')).toBe('ranged')
  })

  it('puts every other weapon under melee, staffs and maces included', () => {
    expect(gearSection('dagger')).toBe('melee')
    expect(gearSection('great-axe')).toBe('melee')
    expect(gearSection('oak-staff')).toBe('melee')
  })

  it('puts armor, robes and the combat suit under armor', () => {
    expect(gearSection('plate-armor')).toBe('armor')
    expect(gearSection('cleric-robes')).toBe('armor')
    expect(gearSection('combat-suit')).toBe('armor')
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
    expect(spellsOfSchool('spell')).toEqual(['firebolt', 'fireball', 'lightning-bolt', 'haste', 'ice-wall'])
    expect(spellsOfSchool('miracle')).toEqual(['heal', 'barrier', 'revive', 'determination'])
  })
})
