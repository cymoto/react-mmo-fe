import { describe, expect, it } from 'vitest'
import { TROOP_KINDS } from '../../../config/troops'
import { TROOP_LEVEL_BONUS, TROOP_LOADOUTS } from '../../../config/troopStats'
import { gearInfo } from '../../../gear/gear'
import { meetsStatNeeds } from '../../../heroes/stats'
import { SPELLS } from '../../magic/spells'
import { troopAsAdventurer, troopGearArmor, troopId, troopKindOf, troopUnit } from '../troops'

const TILE = { x: 1, y: 2 }

describe('troop loadouts', () => {
  it.each(TROOP_KINDS)("a %s's stats meet every need of its gear", (kind) => {
    const { stats, weapon } = TROOP_LOADOUTS[kind]
    const armor = troopGearArmor(kind)
    if (armor) expect(meetsStatNeeds(stats, gearInfo(armor).needs)).toBe(true)
    expect(meetsStatNeeds(stats, gearInfo(weapon).needs)).toBe(true)
  })

  it("a priest's Faith is enough to have learned Heal and Barrier", () => {
    const { stats, spells } = TROOP_LOADOUTS.priest
    for (const spell of spells) expect(meetsStatNeeds(stats, SPELLS[spell].learnNeeds)).toBe(true)
  })
})

describe('troopUnit', () => {
  it('has no hero look: troops keep their own pictures', () => {
    expect(troopUnit('guard', 1, 'troop-guard-1', TILE).look).toBeUndefined()
    expect('look' in troopUnit('rifleman', 2, 'troop-rifleman-1', TILE)).toBe(false)
  })

  it('is a party unit with a troop id, its kind, and full HP', () => {
    const guard = troopUnit('guard', 1, 'troop-guard-2', TILE)
    expect(guard).toMatchObject({ id: 'troop-guard-2', side: 'party', kind: 'guard', tile: TILE, ai: null })
    expect(guard.hp).toBe(guard.maxHp)
    expect(guard.hp).toBeGreaterThan(0)
  })

  it('carries its armor and weapon so the screen can draw it', () => {
    const rifleman = troopUnit('rifleman', 1, 'troop-rifleman-1', TILE)
    expect(rifleman.weapon).toBe('musket')
    expect(rifleman.outfit).toEqual({ armor: 'combat-suit', weapon: 'musket' })
  })

  it("follows its gear's rules, like the adventurers' gear does", () => {
    expect(troopUnit('rifleman', 1, 'r', TILE)).toMatchObject({ cantMoveAndShoot: false, attackRange: 4 })
    expect(troopUnit('guard', 1, 'g', TILE)).toMatchObject({ canParry: true, attackRange: 1 })
    expect(troopUnit('mortarman', 1, 'm', TILE)).toMatchObject({ minAttackRange: 2, attackRange: 10, arcs: true, noDodge: true, cantMoveAndShoot: true })
  })

  it('a priest knows Heal and Barrier and has the Divinity to cast them', () => {
    const priest = troopUnit('priest', 1, 'p', TILE)
    expect(priest.spells).toEqual(['heal', 'barrier'])
    expect(priest.divinity).toBeGreaterThanOrEqual(SPELLS.heal.cost + SPELLS.barrier.cost)
    expect(priest.miraclePower).toBeGreaterThan(0)
  })

  it('the guard has the best defense, the pirate the most HP and the hardest hit, and the mortarman hits hardest from afar', () => {
    const units = TROOP_KINDS.map((kind) => troopUnit(kind, 1, kind, TILE))
    const byKind = (kind: string) => units.find((unit) => unit.kind === kind)!
    const [guard, pirate, mortarman] = [byKind('guard'), byKind('pirate'), byKind('mortarman')]
    for (const other of units.filter((unit) => unit !== guard)) expect(guard.defense).toBeGreaterThan(other.defense)
    for (const other of units.filter((unit) => unit !== pirate)) {
      expect(pirate.maxHp).toBeGreaterThan(other.maxHp)
      expect(pirate.attack).toBeGreaterThan(other.attack)
    }
    const ranged = units.filter((unit) => unit.attackRange > 1)
    for (const other of ranged.filter((unit) => unit !== mortarman)) expect(mortarman.attack).toBeGreaterThan(other.attack)
  })

  it('each garrison level above 1 adds HP, attack and defense', () => {
    const level1 = troopUnit('rifleman', 1, 'r', TILE)
    const level3 = troopUnit('rifleman', 3, 'r', TILE)
    expect(level3.maxHp).toBe(level1.maxHp + 2 * TROOP_LEVEL_BONUS.hp)
    expect(level3.hp).toBe(level3.maxHp)
    expect(level3.attack).toBe(level1.attack + 2 * TROOP_LEVEL_BONUS.attack)
    expect(level3.defense).toBe(level1.defense + 2 * TROOP_LEVEL_BONUS.defense)
  })

  it('a level below 1 (or not a whole number) counts as level 1', () => {
    expect(troopUnit('guard', 0, 'g', TILE)).toEqual(troopUnit('guard', 1, 'g', TILE))
    expect(troopUnit('guard', 2.7, 'g', TILE)).toEqual(troopUnit('guard', 2, 'g', TILE))
  })
})

describe('the pirate mercenary', () => {
  // n: "Add a pirate mercenary garrison guard type it's a buff shirtless guy who uses big hammer".
  const pirate = troopUnit('pirate', 1, 'troop-pirate-1', TILE)

  it('is called a Pirate mercenary', () => {
    expect(pirate.name).toBe('Pirate mercenary 1')
  })

  it('fights up close with the great hammer, which can never parry or counter', () => {
    expect(pirate.weapon).toBe('great-hammer')
    expect(pirate).toMatchObject({ attackRange: 1, canParry: false, counterAttack: false })
  })

  it('is drawn shirtless in its pirate garb, but wears no armor as far as the rules go', () => {
    expect(pirate.outfit).toEqual({ armor: 'pirate-garb', weapon: 'great-hammer' })
    expect(troopGearArmor('pirate')).toBeNull()
    expect(troopAsAdventurer('pirate', 'troop-pirate-1').gear).toEqual({ weapon: 'great-hammer', armor: null })
    expect(pirate.defense).toBe(TROOP_LOADOUTS.pirate.stats.toughness)
  })

  it('is slow: it walks no further than the guard in its chain mail', () => {
    expect(pirate.moveRange).toBeLessThanOrEqual(troopUnit('guard', 1, 'g', TILE).moveRange)
  })
})

describe('troop ids', () => {
  it('are troop-<kind>-<n>, and the kind can be read back', () => {
    expect(troopId('guard', 2)).toBe('troop-guard-2')
    expect(troopKindOf('troop-mortarman-11')).toBe('mortarman')
    expect(troopKindOf(troopUnit('priest', 1, troopId('priest', 1), TILE).id)).toBe('priest')
  })

  it('anything else is no troop', () => {
    expect(troopKindOf('a3')).toBeNull()
    expect(troopKindOf('troop-wizard-1')).toBeNull()
    expect(troopKindOf('troop-guard')).toBeNull()
  })
})
