import { describe, expect, it } from 'vitest'
import { BOSSES, ENEMIES } from '../../config/enemies'
import { STORY } from '../../quests/story/library'
import { GEAR_IDS } from '../../gear/gear'
import { SPELL_IDS } from '../../battle/magic/spells'
import { infoSections } from '../encyclopedia'

// An admin's view: everything, quest events too.
const sections = infoSections({ isAdmin: true })
const entry = (section: string, id: string) => sections.find((s) => s.id === section)!.entries.find((e) => e.id === id)!

describe('infoSections', () => {
  it('lists attributes, melee weapons, ranged weapons, armor, spells, miracles, garrison troops, ships, enemies, bosses, scouting parties and quest events', () => {
    expect(sections.map((s) => s.title)).toEqual([
      'Attributes',
      'Melee weapons',
      'Ranged weapons',
      'Armor',
      'Spells',
      'Miracles',
      'Garrison troops',
      'Ships',
      'Enemies',
      'Bosses',
      'Scouting parties',
      'Quest events',
    ])
  })

  it('lists every boss in BOSSES and every quest scene (twins share an entry), the events in groups', () => {
    expect(sections.find((s) => s.id === 'bosses')!.entries.map((e) => e.id)).toEqual(Object.keys(BOSSES))
    const events = sections.find((s) => s.id === 'events')!
    const facts = events.groups!.flatMap((group) => group.entries.map((e) => `${e.id} ${e.facts.join(' ')}`)).join('\n')
    for (const event of STORY.events) expect(facts.includes(`event-${event.id}`) || facts.includes(`(${event.id})`), event.id).toBe(true)
  })

  it('shows the quest events only to admins (they give away what every choice does)', () => {
    expect(infoSections().map((s) => s.id)).not.toContain('events')
    expect(infoSections({ isAdmin: false }).map((s) => s.id)).not.toContain('events')
    expect(infoSections({ isAdmin: true }).map((s) => s.id)).toContain('events')
  })

  it('lists every garrison troop with its gear, battle numbers, price and upkeep', () => {
    const troops = sections.find((s) => s.id === 'troops')!
    expect(troops.entries.map((e) => e.id)).toEqual(['troop-rifleman', 'troop-guard', 'troop-mortarman', 'troop-priest', 'troop-pirate'])
    const priest = entry('troops', 'troop-priest')
    expect(priest.name).toBe('Priest')
    expect(priest.facts).toContain('Wears Cleric robes and carries a Holy mace')
    expect(priest.facts).toContain('Knows Heal, Barrier')
    expect(priest.facts.join(' ')).toMatch(/At garrison level 1: HP \d+ · Divinity \d+ · Attack \d+ · Defense \d+ · Move \d+ · Range \d+/)
    expect(entry('troops', 'troop-guard').facts.join(' ')).toMatch(/At garrison level 1: HP \d+ · Attack \d+ · Defense \d+ · Move \d+ · Range \d+/)
    expect(priest.facts).toContain('Hire for 2 silver, then 5 copper a day')
    expect(entry('troops', 'troop-guard').facts).not.toContain('Knows ')
  })

  it('lists the six ship kinds and the wall cannon', () => {
    const ships = sections.find((s) => s.id === 'ships')!
    expect(ships.art).toBe('ship')
    expect(ships.entries.map((e) => e.name)).toEqual(['Transport', 'Escort', 'Ship of the Line', 'Skiff', 'Skirmisher', 'Raider', 'Wall cannon'])
  })

  it('lists every item, spell, miracle and enemy kind once', () => {
    const ids = sections.flatMap((s) => s.entries.map((e) => e.id))
    for (const id of [...GEAR_IDS, ...SPELL_IDS, ...Object.keys(ENEMIES)]) expect(ids.filter((other) => other === id)).toHaveLength(1)
  })

  it('says what a weapon does, needs (or that it needs nothing), uses up and costs', () => {
    expect(entry('melee', 'wooden-club').facts).toContain('Needs nothing')
    const mortar = entry('ranged', 'mortar')
    expect(mortar.name).toBe('Mortar')
    expect(mortar.facts).toContain('Needs Wisdom 5')
    expect(mortar.facts.join(' ')).toContain('uses 5 gunpowder per attack')
    expect(mortar.facts.join(' ')).toContain("can't move and shoot")
    expect(mortar.facts).toContain('Price: 5 silver')
  })

  it('says what a spell costs in MP and crystals, what it hits and what it needs', () => {
    const firebolt = entry('spells', 'firebolt')
    expect(firebolt.facts).toContain('Costs 3 MP and 3 magic crystals')
    expect(firebolt.facts).toContain('Hits one enemy up to 3 away')
    expect(firebolt.facts).toContain('Learn with Intelligence 3, cast with Agility 3')
    expect(firebolt.facts).toContain('Full strength only with an Oak staff in hand (25% without)')
    expect(entry('miracles', 'haste').facts.join(' ')).not.toContain('Full strength')
  })

  it('says what a miracle costs in Divinity and reverence, leaving out the Agility to cast for one that needs none', () => {
    expect(entry('miracles', 'heal').facts).toContain('Costs 3 Divinity and 3 reverence')
    expect(entry('miracles', 'heal').facts).toContain('Learn with Faith 3')
  })

  it('says where each spell and miracle sits in its tree and what unlocking it costs', () => {
    expect(entry('spells', 'firebolt').facts).toContain('Fire path, step 1: starts unlocked')
    expect(entry('spells', 'fireball').facts).toContain('Fire path, step 2: unlock at the Magic Academy for 300 magic crystals, after Firebolt')
    expect(entry('miracles', 'greater-heal').facts).toContain('Healing path, step 2: unlock at the Temple for 300 reverence, after Heal')
    expect(entry('miracles', 'determination').facts).toContain('Resolve path, step 1: unlock at the Temple for 100 reverence')
  })

  it('gives an enemy’s numbers, class and how it behaves', () => {
    const rifleman = entry('enemies', 'skeleton_rifleman')
    expect(rifleman.facts.some((fact) => fact.startsWith('At CR 1: HP '))).toBe(true)
    expect(rifleman.facts).toContain('Class: rifleman')
    expect(rifleman.facts).toContain("Can't move and shoot")
    expect(rifleman.facts.some((fact) => fact.startsWith('Behaves: '))).toBe(true)
  })

  it('gives a mortarman’s range from its closest to its furthest, and its mortar rules', () => {
    const facts = entry('enemies', 'troll_mortarman').facts
    expect(facts.some((fact) => fact.includes('Range 2 to 10'))).toBe(true)
    expect(facts).toContain('Shells arc over mountains')
    expect(facts).toContain("Can't dodge")
  })


  it('explains challenge rating above the enemies, from the config numbers', () => {
    const enemies = infoSections().find((section) => section.id === 'enemies')!
    expect(enemies.intro).toBe(
      'Enemy stats depend on the quest’s challenge rating (CR). Every quest is CR 1 for now, and the stats below are at CR 1. Each CR above 1 adds 50% of the CR 1 HP, +1 attack, spell power and miracle power (only the kinds it has), and +1 defense and resistance every 2 CR.',
    )
    expect(infoSections().find((section) => section.id === 'melee')!.intro).toBeUndefined()
  })

  it('lists a special enemy’s ability, and none for a plain one', () => {
    expect(entry('enemies', 'wraith').facts).toContain(
      'Ability: Life drain: instead of attacking, takes 2 HP from every hero within 3 squares and heals itself by the total',
    )
    expect(entry('enemies', 'skeleton').facts.some((fact) => fact.startsWith('Ability'))).toBe(false)
  })

  it('explains the chaos siren passing through units and resting to heal, from the config numbers', () => {
    const facts = entry('enemies', 'chaos_siren').facts
    expect(facts).toContain('Passes through anyone in its way (heroes, troops, other enemies), but must stop on an empty tile')
    expect(facts).toContain(
      'Rests: on a turn it neither moves nor attacks, heals 25% of its most HP. Once badly hurt with no hero within 6 steps, it stops running and rests',
    )
    expect(entry('enemies', 'skeleton').facts.some((fact) => fact.startsWith('Rests'))).toBe(false)
  })
})

describe('infoSections details', () => {
  it('starts each item with what it does, never with a small letter', () => {
    for (const section of sections.filter((s) => s.art === 'gear')) {
      for (const item of section.entries) expect(item.facts[0]).not.toMatch(/^[a-z]/)
    }
  })

  it('lists the old secondary weapons with the other weapons, with no word of a secondary slot', () => {
    expect(entry('melee', 'parrying-knife').facts.join(' ')).not.toContain('secondary')
    expect(entry('ranged', 'hand-crossbow').name).toBe('Hand crossbow')
  })


  it('gives an enemy’s numbers at challenge rating 1, with a magic enemy’s magic attack instead of its physical one', () => {
    expect(entry('enemies', 'skeleton').facts[0]).toBe('At CR 1: HP 12 · Attack 3 · Defense 1 · Resistance 0')
    expect(entry('enemies', 'ice_wizard').facts[0]).toContain('Magic attack 3')
  })

  it('lists the spells an enemy casts', () => {
    expect(entry('enemies', 'bone_priest').facts).toContain('Casts Heal')
  })
})
