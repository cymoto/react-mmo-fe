import { describe, expect, it } from 'vitest'
import { describeBonus, type GearId } from '../gear'

describe('describeBonus', () => {
  // These lines are shown on screen in the armory, the Info tab and the battle popup.
  // Each line lists the bonuses, then stat bonuses, then special rules: spell and miracle power
  // in plain words, reach and ammo ("arrow" for one, the same word for any gunpowder), and the
  // stat a weapon hits with when it isn't Strength.
  it.each<[GearId, string]>([
    ['wooden-club', '+1 attack, counter attacks'],
    ['cleric-robes', '+1 armor, +2 Faith'],
    ['plate-armor', '+7 armor, heavy armor, -5 Agility'],
    ['lance-and-shield', '+3 attack, +1 armor, can parry, counter attacks'],
    ['oak-staff', '+3 spell power, powers up spells (25% as strong without it)'],
    ['mage-robe', '+1 armor, +2 spell power'],
    ['holy-mace', '+2 attack, +2 miracle power, powers up miracles (25% as strong without it)'],
    ['hunting-bow', '+3 attack, range 2, uses 1 arrow per attack'],
    ['musket', '+6 attack, range 4, steadier aim standing still, uses 1 gunpowder per attack'],
    ['mortar', "+7 attack, hits with Wisdom, range 2 to 10, fires over mountains, can't move and shoot, no dodging while held, uses 5 gunpowder per attack"],
    ['dagger', '+2 attack, hits with Agility, counter attacks'],
    ['parrying-knife', '+1 attack, hits with Agility, can parry, counter attacks'],
    ['throwing-knives', '+1 attack, hits with Agility, range 2'],
    ['hand-crossbow', '+2 attack, range 3, uses 1 arrow per attack'],
    ['great-hammer', "+12 attack, hard to hit with, can't parry"],
  ])('describes %s as "%s"', (id, text) => {
    expect(describeBonus(id)).toBe(text)
  })

  it('says nothing about powering up for a weapon that isn’t a casting weapon', () => {
    expect(describeBonus('short-sword')).not.toContain('powers up')
  })
})
