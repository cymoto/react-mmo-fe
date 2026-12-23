/**
 * Checks on the config files themselves: that the lists in them only name
 * things that exist, and that their helpers build entries the way their
 * comments say. A typo in a config file then fails here, not in a battle.
 */
import { describe, expect, it } from 'vitest'
import { BULLSEYE_RADIUS, CROSSHAIR_WAVES, HIT_RADIUS } from '../aimingGame'
import { ARMOR, ARMOR_WEIGHTS } from '../armor'
import { BUILDINGS } from '../buildings'
import { ENEMY_ATTACK_EFFECTS, EFFECTS, SPELL_EFFECTS, WEAPON_EFFECTS } from '../effects'
import { DEFAULT_MINIONS, ENEMIES, isEnemyKind, MINIONS_BY_TAG } from '../enemies'
import { ENEMY_CLASSES } from '../enemyClasses'
import { KINGDOM_SPOT, MAP_HEIGHT, MAP_WIDTH, VILLAGE_SPOTS } from '../map'
import { TRADE_FAIRNESS_MAX, TRADE_FAIRNESS_MIN, TRADE_VALUE_MAX, TRADE_VALUE_MIN } from '../mail'
import { MIRACLE_CONFIG } from '../miracles'
import { SPELL_CONFIG } from '../spells'
import { SECONDARY_WEAPONS, WEAPONS } from '../weapons'

describe('enemies config', () => {
  it('only lists real enemy kinds as minions', () => {
    for (const kinds of [...Object.values(MINIONS_BY_TAG), DEFAULT_MINIONS]) {
      for (const kind of kinds) expect(isEnemyKind(kind)).toBe(true)
    }
  })

  it('knows a real enemy kind from a made-up one', () => {
    expect(isEnemyKind('skeleton')).toBe(true)
    expect(isEnemyKind('dragon')).toBe(false)
  })

  it('gives an enemy of a class its class’s numbers, unless the kind changes them', () => {
    expect(ENEMIES.skeleton_archer).toMatchObject({ ...ENEMY_CLASSES.archer, enemyClass: 'archer' })
    // The spearman is a tank with a longer reach and more HP than the class gives.
    expect(ENEMIES.spearman).toMatchObject({ enemyClass: 'tank', range: 2, hp: 14, tags: ENEMY_CLASSES.tank.tags })
  })

  it('gives a plain enemy the plain melee numbers for what it leaves out', () => {
    expect(ENEMIES.skeleton).toMatchObject({ range: 1, attackKind: 'physical', tags: ['brute'], enemyClass: null, ability: null })
  })

  it('only gives attack effects to real enemy kinds', () => {
    for (const kind of Object.keys(ENEMY_ATTACK_EFFECTS)) expect(isEnemyKind(kind)).toBe(true)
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

  it('puts main weapons in the weapon slot and secondary weapons in the secondary slot', () => {
    for (const weapon of Object.values(WEAPONS)) expect(weapon.slot).toBe('weapon')
    for (const weapon of Object.values(SECONDARY_WEAPONS)) expect(weapon.slot).toBe('secondary')
  })

  it('only gives shots to real weapons', () => {
    const weaponIds = [...Object.keys(WEAPONS), ...Object.keys(SECONDARY_WEAPONS)]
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

describe('aiming game config', () => {
  it('has crosshair waves whose shares add up to 1, so the crosshair stays within its reach', () => {
    const total = CROSSHAIR_WAVES.reduce((sum, wave) => sum + wave.share, 0)
    expect(total).toBeCloseTo(1)
  })

  it('has a bullseye inside the hit area', () => {
    expect(BULLSEYE_RADIUS).toBeLessThan(HIT_RADIUS)
  })
})
