import { describe, expect, it } from 'vitest'
import { ENEMY_CLASS_IDS, ENEMY_CLASSES } from '../enemyClasses'
import { ENEMIES, MINIONS_BY_TAG } from '../enemies'
import { enemyUnit } from '../enemyUnits'

describe('enemy classes', () => {
  it('are tank, assassin, archer, rifleman, priest and mortarman', () => {
    expect(ENEMY_CLASS_IDS).toEqual(['tank', 'assassin', 'archer', 'rifleman', 'priest', 'mortarman'])
  })

  it('a tank is the hardest to hurt and guards its allies', () => {
    const defenses = ENEMY_CLASS_IDS.map((id) => ENEMY_CLASSES[id].defense ?? 0)
    expect(ENEMY_CLASSES.tank.defense).toBe(Math.max(...defenses))
    expect(ENEMY_CLASSES.tank.tags).toContain('guardian')
  })

  it('a melee assassin fights next to you and hunts the weakest adventurer', () => {
    expect(ENEMY_CLASSES.assassin.range ?? 1).toBe(1)
    expect(ENEMY_CLASSES.assassin.tags).toContain('assassin')
  })

  it('an archer shoots from range, and a rifleman shoots further but can’t move and shoot', () => {
    expect(ENEMY_CLASSES.archer.range).toBeGreaterThan(1)
    expect(ENEMY_CLASSES.rifleman.range).toBeGreaterThan(ENEMY_CLASSES.archer.range!)
    expect(ENEMY_CLASSES.rifleman.cantMoveAndShoot).toBe(true)
    expect(ENEMY_CLASSES.archer.cantMoveAndShoot ?? false).toBe(false)
  })

  it('a priest knows Heal and has Divinity to pay for it', () => {
    expect(ENEMY_CLASSES.priest.spells).toEqual(['heal'])
    expect(ENEMY_CLASSES.priest.divinity).toBeGreaterThan(0)
  })

  it('every class has at least one enemy kind, and each shows up beside some villain', () => {
    const fighting = new Set(Object.values(MINIONS_BY_TAG).flat())
    for (const enemyClass of ENEMY_CLASS_IDS) {
      const kinds = Object.keys(ENEMIES).filter((kind) => ENEMIES[kind].enemyClass === enemyClass)
      expect(kinds.length, enemyClass).toBeGreaterThan(0)
      expect(kinds.some((kind) => fighting.has(kind)), enemyClass).toBe(true)
    }
  })

  it('an enemy unit carries its class’s rules onto the grid', () => {
    expect(enemyUnit('skeleton_rifleman', 'e1', { x: 6, y: 1 }).cantMoveAndShoot).toBe(true)
    const priest = enemyUnit('bone_priest', 'e2', { x: 6, y: 2 })
    expect(priest.spells).toEqual(['heal'])
    expect(priest.divinity).toBe(priest.maxDivinity)
    expect(priest.divinity).toBeGreaterThan(0)
  })
})
