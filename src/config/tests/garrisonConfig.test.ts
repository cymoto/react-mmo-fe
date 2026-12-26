/**
 * Checks on the garrison config files (garrison.ts, troops.ts, troopStats.ts
 * and fights.ts): that the numbers are in a sensible order and the lists only
 * name things that exist. A typo then fails here, not in a fight.
 */
import { describe, expect, it } from 'vitest'
import { isEnemyKind } from '../enemies'
import {
  AUTO_DEFENSE_MAX,
  AUTO_DEFENSE_PER_TROOP,
  FIGHT_STRENGTH_MAX,
  GARRISON_LEVEL_FIRST_PRICE,
  GARRISON_LEVEL_PRICE_GROWTH,
  GARRISON_LEVEL_RAID_KEEP,
  GARRISON_MAX_LEVEL,
  GARRISON_START_LEVEL,
  SECONDS_PER_DAY,
  TROOP_CAP_BASE,
  TROOP_PRICES,
} from '../garrison'
import { AMBUSH_ENEMIES, AMBUSH_MAP_COLS, AMBUSH_MAP_ROWS, BASE_ENEMIES, CART_RING_CENTRE, CART_RING_GAP, fightSupplies, GATE_ROWS, MAX_ENEMIES, RAID_ENEMIES, RAID_SPAWN_COLUMNS, VILLAGE_MAP_COLS, VILLAGE_MAP_ROWS, WALL_COLUMN } from '../fights'
import { isTroopKind, noTroops, TROOP_KINDS } from '../troops'
import { TROOP_LOADOUTS } from '../troopStats'

describe('troop kinds', () => {
  it('gives no troops of every kind', () => {
    expect(noTroops()).toEqual({ rifleman: 0, guard: 0, mortarman: 0, priest: 0, pirate: 0 })
  })

  it('makes a fresh object each time, so changing one never changes another', () => {
    const first = noTroops()
    first.guard = 5
    expect(noTroops().guard).toBe(0)
  })

  it('knows a troop kind from anything else', () => {
    for (const kind of TROOP_KINDS) expect(isTroopKind(kind)).toBe(true)
    expect(isTroopKind('knight')).toBe(false)
    expect(isTroopKind(3)).toBe(false)
    expect(isTroopKind(undefined)).toBe(false)
  })

  it('has a price, a loadout and an auto-defense share for every kind', () => {
    for (const kind of TROOP_KINDS) {
      expect(TROOP_PRICES[kind]).toBeGreaterThan(0)
      expect(TROOP_LOADOUTS[kind].name).not.toBe('')
      expect(AUTO_DEFENSE_PER_TROOP[kind]).toBeGreaterThan(0)
    }
  })
})

describe('garrison config', () => {
  it('starts a garrison at a level it can still be upgraded from', () => {
    expect(GARRISON_START_LEVEL).toBeGreaterThanOrEqual(1)
    expect(GARRISON_START_LEVEL).toBeLessThan(GARRISON_MAX_LEVEL)
  })

  it('makes each garrison level cost something, and more than the last', () => {
    expect(GARRISON_LEVEL_FIRST_PRICE).toBeGreaterThan(0)
    expect(GARRISON_LEVEL_PRICE_GROWTH).toBeGreaterThan(1)
  })

  it('has room for troops, and cuts the raid chance without ending it', () => {
    expect(TROOP_CAP_BASE).toBeGreaterThan(0)
    expect(GARRISON_LEVEL_RAID_KEEP).toBeGreaterThan(0)
    expect(GARRISON_LEVEL_RAID_KEEP).toBeLessThan(1)
  })

  it('always leaves some risk of a battle when troops beat off raids by themselves', () => {
    expect(AUTO_DEFENSE_MAX).toBeLessThan(1)
  })

  it('counts a day as 24 hours of seconds', () => {
    expect(SECONDS_PER_DAY).toBe(86_400)
  })

  it('never makes a fight weaker than strength 1', () => {
    expect(FIGHT_STRENGTH_MAX).toBeGreaterThanOrEqual(1)
  })
})

describe('fights config', () => {
  it('only sends real enemy kinds', () => {
    for (const kind of [...AMBUSH_ENEMIES, ...RAID_ENEMIES]) expect(isEnemyKind(kind)).toBe(true)
  })

  it('brings at least one enemy, and no more than the most', () => {
    expect(BASE_ENEMIES).toBeGreaterThanOrEqual(1)
    expect(BASE_ENEMIES).toBeLessThanOrEqual(MAX_ENEMIES)
  })

  it('puts the ring of carts inside the ambush map (off its edge), and the wall and the gate on the village map', () => {
    expect(CART_RING_CENTRE.x).toBeGreaterThan(1)
    expect(CART_RING_CENTRE.y).toBeGreaterThan(1)
    expect(CART_RING_CENTRE.x).toBeLessThan(AMBUSH_MAP_COLS - 2)
    expect(CART_RING_CENTRE.y).toBeLessThan(AMBUSH_MAP_ROWS - 2)
    // The gap is one of the 8 tiles round the middle square.
    expect(Math.max(Math.abs(CART_RING_GAP.x), Math.abs(CART_RING_GAP.y))).toBe(1)
    for (const row of GATE_ROWS) expect(row).toBeLessThan(VILLAGE_MAP_ROWS)
    // The wall, and the raiders' starting columns to its right, all fit across the map.
    expect(WALL_COLUMN + RAID_SPAWN_COLUMNS).toBeLessThan(VILLAGE_MAP_COLS)
  })

  it('gives each fight a fresh pile of every supply', () => {
    const supplies = fightSupplies()
    expect(Object.keys(supplies).sort()).toEqual(['arrows', 'crystals', 'gunpowder', 'reverence'])
    supplies.arrows = 0
    expect(fightSupplies().arrows).toBeGreaterThan(0)
  })
})
