/**
 * Checks on the config files themselves: that the lists in them only name
 * things that exist, and that their helpers build entries the way their
 * comments say. A typo in a config file then fails here, not in a battle.
 * (The garrison and battle-game configs have their own test files beside this one.)
 */
import { describe, expect, it } from 'vitest'
import { ARMOR, ARMOR_WEIGHTS } from '../armor'
import { BUILDINGS } from '../buildings'
import { ENEMY_ATTACK_EFFECTS, EFFECTS, SPELL_EFFECTS, WEAPON_EFFECTS } from '../effects'
import { BOSS_PICTURES, DEFAULT_MINIONS, ENEMIES, isEnemyKind, MINIONS_BY_TAG } from '../enemies'
import { ENEMY_CLASSES } from '../enemyClasses'
import { KINGDOM_SPOT, MAP_HEIGHT, MAP_WIDTH, VILLAGE_SPOTS } from '../map'
import { TRADE_FAIRNESS_MAX, TRADE_FAIRNESS_MIN, TRADE_VALUE_MAX, TRADE_VALUE_MIN } from '../mail'
import { MIRACLE_CONFIG } from '../miracles'
import {
  BOARDING_BASE_CHANCE,
  BOARDING_MAX_CHANCE,
  BOARDING_MIN_CHANCE,
  BOARDING_RANGE,
  DEFAULT_CREW,
  DEFAULT_RIFLEMEN,
  MAX_CREW,
  MAX_RIFLEMEN,
  RIFLE_RANGE,
  SEA_COLS,
  SEA_ROCKS,
  SEA_ROWS,
  SEA_START_COLUMNS,
} from '../naval'
import { SHIP_KINDS } from '../port'
import { SPELL_CONFIG } from '../spells'
import { WEAPONS } from '../weapons'

describe('enemies config', () => {
  it('knows a real enemy kind from a made-up one, and only lists real enemy kinds as minions', () => {
    expect(isEnemyKind('skeleton')).toBe(true)
    expect(isEnemyKind('dragon')).toBe(false)
    for (const kinds of [...Object.values(MINIONS_BY_TAG), DEFAULT_MINIONS]) {
      for (const kind of kinds) expect(isEnemyKind(kind)).toBe(true)
    }
  })

  it('gives an enemy of a class its class’s numbers, unless the kind changes them', () => {
    expect(ENEMIES.skeleton_archer).toMatchObject({ ...ENEMY_CLASSES.archer, enemyClass: 'archer' })
    // The spearman is a tank with a longer reach and more HP than the class gives.
    expect(ENEMIES.spearman).toMatchObject({ enemyClass: 'tank', range: 2, hp: 14, tags: ENEMY_CLASSES.tank.tags })
  })

  it('gives a plain enemy the plain melee numbers for what it leaves out', () => {
    expect(ENEMIES.skeleton).toMatchObject({ range: 1, attackKind: 'physical', tags: ['brute'], enemyClass: null, ability: null })
  })

  it('only gives attack effects to real enemy kinds (or villains drawn as their own picture, like Dr Warmachine or the dragon)', () => {
    const bossPictures = Object.values(BOSS_PICTURES)
    for (const kind of Object.keys(ENEMY_ATTACK_EFFECTS)) expect(isEnemyKind(kind) || bossPictures.includes(kind)).toBe(true)
  })
})

describe('gear config', () => {
  it('gives light, medium and heavy armor the needs of its weight', () => {
    expect(ARMOR['leather-armor'].needs).toEqual(ARMOR_WEIGHTS.light.needs)
    expect(ARMOR['chain-mail'].needs).toEqual(ARMOR_WEIGHTS.medium.needs)
    expect(ARMOR['plate-armor'].needs).toEqual(ARMOR_WEIGHTS.heavy.needs)
  })

  it('makes robes and suits raise one stat by 2 and need 2 of it', () => {
    expect(ARMOR['cleric-robes']).toMatchObject({ needs: { faith: 2 }, statBonus: { faith: 2 } })
    expect(ARMOR['combat-suit']).toMatchObject({ needs: { agility: 2 }, statBonus: { agility: 2 } })
  })

  it('puts every weapon in the weapon slot (everyone carries one weapon)', () => {
    for (const weapon of Object.values(WEAPONS)) expect(weapon.slot).toBe('weapon')
  })

  it('only gives shots to real weapons', () => {
    const weaponIds = Object.keys(WEAPONS)
    for (const id of Object.keys(WEAPON_EFFECTS)) expect(weaponIds).toContain(id)
  })
})

describe('spells and effects config', () => {
  it('gives every spell and miracle an effect', () => {
    for (const id of [...Object.keys(SPELL_CONFIG), ...Object.keys(MIRACLE_CONFIG)]) expect(SPELL_EFFECTS[id]).toBeDefined()
  })

  it('lets every effect, and the burst after it, finish before a fight card closes (it starts 350 ms in, and the card closes at 1400 ms)', () => {
    for (const style of Object.values(EFFECTS)) {
      const burstMs = style.burst ? EFFECTS[style.burst].ms : 0
      expect(350 + style.ms + burstMs).toBeLessThanOrEqual(1400)
    }
  })
})

describe('map and mail config', () => {
  it('puts the castle and every village inside the map', () => {
    for (const spot of [KINGDOM_SPOT, ...VILLAGE_SPOTS]) {
      expect(spot.x).toBeGreaterThanOrEqual(0)
      expect(spot.x).toBeLessThanOrEqual(MAP_WIDTH)
      expect(spot.y).toBeGreaterThanOrEqual(0)
      expect(spot.y).toBeLessThanOrEqual(MAP_HEIGHT)
    }
  })

  it('makes every building cost something and grow in price', () => {
    for (const building of Object.values(BUILDINGS)) {
      expect(building.firstCost).toBeGreaterThan(0)
      expect(building.priceGrowth).toBeGreaterThan(1)
    }
  })

  it('keeps trade sizes and fairness in order (lowest below highest)', () => {
    expect(TRADE_VALUE_MIN).toBeLessThan(TRADE_VALUE_MAX)
    expect(TRADE_FAIRNESS_MIN).toBeLessThan(TRADE_FAIRNESS_MAX)
  })
})

describe('naval config', () => {
  it('keeps its numbers fitting together: boarding chances in order, boarding no farther than rifle range, open water between the starting areas, and ships starting inside the setup limits', () => {
    expect(BOARDING_MIN_CHANCE).toBeLessThanOrEqual(BOARDING_BASE_CHANCE)
    expect(BOARDING_BASE_CHANCE).toBeLessThanOrEqual(BOARDING_MAX_CHANCE)
    expect(BOARDING_RANGE).toBeLessThanOrEqual(RIFLE_RANGE)
    expect(SEA_START_COLUMNS * 2).toBeLessThan(SEA_COLS)
    expect(DEFAULT_RIFLEMEN).toBeLessThanOrEqual(MAX_RIFLEMEN)
    expect(DEFAULT_CREW).toBeLessThanOrEqual(MAX_CREW)
  })

  it('makes the sea about twice the old 16 by 10 in area (n: "2x as many squares")', () => {
    const oldArea = 16 * 10
    expect(SEA_COLS * SEA_ROWS).toBeGreaterThanOrEqual(oldArea * 2 * 0.95)
    expect(SEA_COLS * SEA_ROWS).toBeLessThanOrEqual(oldArea * 2 * 1.05)
  })

  it('scatters more rocks on the bigger sea, but never more than the open middle can hold', () => {
    expect(SEA_ROCKS.min).toBeGreaterThan(3)
    expect(SEA_ROCKS.min).toBeLessThanOrEqual(SEA_ROCKS.max)
    const middleTiles = (SEA_COLS - SEA_START_COLUMNS * 2) * SEA_ROWS
    expect(SEA_ROCKS.max).toBeLessThan(middleTiles / 4)
  })

  it('lets a Ship of the Line carry 12 riflemen (n), and the ship panel’s Riflemen bar is long enough for every kind', () => {
    expect(SHIP_KINDS['ship-of-the-line'].maxRiflemen).toBe(12)
    for (const kind of Object.values(SHIP_KINDS)) expect(kind.maxRiflemen).toBeLessThanOrEqual(MAX_RIFLEMEN)
  })
})
