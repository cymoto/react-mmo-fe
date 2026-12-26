import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { unitFromAdventurer } from '../adventurerUnit'

const stats = { strength: 4, intelligence: 3, agility: 5, wisdom: 2, faith: 2, toughness: 3 }

describe('unitFromAdventurer', () => {
  const mira = makeTestAdventurer({ id: 'a1', name: 'Mira', stats, gear: { weapon: 'short-sword', armor: 'mage-robe' } })

  it('brings the adventurer in with their quest HP and full MP and Divinity', () => {
    const unit = unitFromAdventurer(mira, 12, {}, { x: 1, y: 2 })
    expect(unit).toMatchObject({ id: 'a1', side: 'party', name: 'Mira', hp: 12, tile: { x: 1, y: 2 } })
    expect(unit.maxMp).toBe(2 * 3 + 2)
    expect(unit.mp).toBe(unit.maxMp)
    expect(unit.divinity).toBe(4)
  })

  it('carries the hero’s look, so the battle can draw their face and hair', () => {
    const look = { gender: 'female', skin: 'tan', hair: 'ponytail', hairColor: 'red' } as const
    const unit = unitFromAdventurer({ ...mira, look }, 12, {}, { x: 0, y: 0 })
    expect(unit.look).toEqual(look)
  })

  it('adds gear bonuses to the fighting numbers', () => {
    const unit = unitFromAdventurer(mira, 12, {}, { x: 0, y: 0 })
    // Short sword +3 attack; mage robe +1 armor and +2 spell power.
    expect(unit.attack).toBe(4 + 3)
    expect(unit.defense).toBe(3 + 1)
    expect(unit.spellPower).toBe(3 + 2)
    expect(unit.resistance).toBe(2)
    expect(unit.moveRange).toBe(4)
  })

  it('fights with a tiered item\'s bigger bonus, and keeps its tier on the unit', () => {
    const tiered = { ...mira, gear: { weapon: 'short-sword@gold', armor: 'mage-robe@bronze' } as const }
    const unit = unitFromAdventurer(tiered, 12, {}, { x: 0, y: 0 })
    // Gold is 3 tiers up (+3 attack), Bronze 1 (+1 armor, +1 spell power).
    expect(unit.attack).toBe(4 + 3 + 3)
    expect(unit.defense).toBe(3 + 1 + 1)
    expect(unit.spellPower).toBe(3 + 2 + 1)
    expect(unit.weapon).toBe('short-sword@gold')
  })

  it('keeps its own Toughness and Strength (after the quest’s changes) for the strike game', () => {
    expect(unitFromAdventurer(mira, 12, {}, { x: 0, y: 0 })).toMatchObject({ toughness: 3, strength: 4 })
    expect(unitFromAdventurer(mira, 12, { strength: 2, toughness: -1 }, { x: 0, y: 0 })).toMatchObject({ toughness: 2, strength: 6 })
  })

  it('counts stat changes from the quest', () => {
    const unit = unitFromAdventurer(mira, 12, { strength: 2, agility: -1 }, { x: 0, y: 0 })
    expect(unit.attack).toBe(6 + 3)
    expect(unit.agility).toBe(4)
    expect(unit.moveRange).toBe(3)
  })

  it('shoots 2 tiles with a bow and hits 1 tile with anything else', () => {
    const archer = makeTestAdventurer({ stats, gear: { weapon: 'hunting-bow', armor: null } })
    expect(unitFromAdventurer(archer, 10, {}, { x: 0, y: 0 }).attackRange).toBe(2)
    expect(unitFromAdventurer(mira, 10, {}, { x: 0, y: 0 }).attackRange).toBe(1)
  })

  it('casts the spells they learned, as long as their Agility after armor is high enough', () => {
    const learned = { ...mira, spells: ['firebolt' as const, 'heal' as const] }
    expect(unitFromAdventurer(learned, 10, {}, { x: 0, y: 0 }).spells).toEqual(['firebolt', 'heal'])
    const armored = { ...learned, stats: { ...stats, agility: 3 }, gear: { weapon: null, armor: 'chain-mail' as const } }
    expect(unitFromAdventurer(armored, 10, {}, { x: 0, y: 0 }).spells).toEqual(['heal'])
    expect(unitFromAdventurer(makeTestAdventurer({ stats }), 10, {}, { x: 0, y: 0 }).spells).toEqual([])
  })

  it('armor’s Agility cost lowers dodging and walking', () => {
    const knight = makeTestAdventurer({ stats: { ...stats, agility: 5 }, gear: { weapon: null, armor: 'chain-mail' } })
    const unit = unitFromAdventurer(knight, 10, {}, { x: 0, y: 0 })
    expect(unit.agility).toBe(5 - 3)
    expect(unit.moveRange).toBe(3)
  })

  it('robes raise the stat they give: scholar robes add Intelligence, so more MP and spell power', () => {
    const scholar = makeTestAdventurer({ stats, gear: { weapon: null, armor: 'scholar-robes' } })
    const unit = unitFromAdventurer(scholar, 10, {}, { x: 0, y: 0 })
    expect(unit.maxMp).toBe(2 * (3 + 2) + 2)
    expect(unit.spellPower).toBe(3 + 2)
  })

  it('a dagger hits with Agility instead of Strength', () => {
    const rogue = makeTestAdventurer({ stats, gear: { weapon: 'dagger', armor: null } })
    expect(unitFromAdventurer(rogue, 10, {}, { x: 0, y: 0 }).attack).toBe(5 + 2)
  })

  it('a lance and shield lets them parry; a musket reaches 4 tiles and can move and shoot', () => {
    const guard = makeTestAdventurer({ stats, gear: { weapon: 'lance-and-shield', armor: null } })
    expect(unitFromAdventurer(guard, 10, {}, { x: 0, y: 0 })).toMatchObject({ canParry: true, cantMoveAndShoot: false })
    const gunner = makeTestAdventurer({ stats, gear: { weapon: 'musket', armor: null } })
    expect(unitFromAdventurer(gunner, 10, {}, { x: 0, y: 0 })).toMatchObject({ canParry: false, cantMoveAndShoot: false, attackRange: 4 })
  })

  it('a great hammer can’t parry, so enemy melee hits just land', () => {
    const smasher = makeTestAdventurer({ stats, gear: { weapon: 'great-hammer', armor: null } })
    expect(unitFromAdventurer(smasher, 10, {}, { x: 0, y: 0 })).toMatchObject({ canParry: false, attackRange: 1, weapon: 'great-hammer' })
  })
})
