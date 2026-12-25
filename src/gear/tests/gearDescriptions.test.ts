import { describe, expect, it } from 'vitest'
import { describeBonus } from '../gear'

describe('describeBonus', () => {
  // These lines are shown on screen in the armory, the Info tab and the battle popup.
  it('lists the bonuses, then stat bonuses, then special rules', () => {
    expect(describeBonus('wooden-club')).toBe('+1 attack, counter attacks')
    expect(describeBonus('cleric-robes')).toBe('+1 armor, +2 Faith')
    expect(describeBonus('plate-armor')).toBe('+7 armor, heavy armor, -5 Agility')
    expect(describeBonus('lance-and-shield')).toBe('+3 attack, +1 armor, can parry, counter attacks')
  })

  it('names spell power and miracle power in plain words', () => {
    expect(describeBonus('oak-staff')).toBe('+3 spell power, powers up spells (25% as strong without it)')
    expect(describeBonus('mage-robe')).toBe('+1 armor, +2 spell power')
    expect(describeBonus('holy-mace')).toBe('+2 attack, +2 miracle power, powers up miracles (25% as strong without it)')
  })

  it('describes reach and ammo, with "arrow" for one and the same word for any gunpowder', () => {
    expect(describeBonus('hunting-bow')).toBe('+3 attack, range 2, uses 1 arrow per attack')
    expect(describeBonus('musket')).toBe('+6 attack, range 4, steadier aim standing still, uses 1 gunpowder per attack')
    expect(describeBonus('mortar')).toBe(
      "+7 attack, hits with Wisdom, range 2 to 10, fires over mountains, can't move and shoot, no dodging while held, uses 5 gunpowder per attack",
    )
  })

  it('says which stat a weapon hits with when it isn’t Strength', () => {
    expect(describeBonus('dagger')).toBe('+2 attack, hits with Agility, counter attacks')
    expect(describeBonus('parrying-knife')).toBe('+1 attack, hits with Agility, can parry, counter attacks')
  })

  it('describes the knives and the hand crossbow too', () => {
    expect(describeBonus('throwing-knives')).toBe('+1 attack, hits with Agility, range 2')
    expect(describeBonus('hand-crossbow')).toBe('+2 attack, range 3, uses 1 arrow per attack')
  })

  it('says a great hammer is hard to hit with and can’t parry', () => {
    expect(describeBonus('great-hammer')).toBe("+12 attack, hard to hit with, can't parry")
  })
})

describe('describeBonus for the casting weapons', () => {
  it('says the oak staff powers up spells and the holy mace powers up miracles', () => {
    expect(describeBonus('oak-staff')).toContain('powers up spells')
    expect(describeBonus('holy-mace')).toContain('powers up miracles')
    expect(describeBonus('short-sword')).not.toContain('powers up')
  })
})
