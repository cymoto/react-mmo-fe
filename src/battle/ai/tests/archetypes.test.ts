/**
 * The AI archetypes in battle (see src/config/aiArchetypes.ts): real enemies
 * and bosses, built from their stat blocks, doing what their archetype says.
 * Also checks that an enemy from an old save (tags but no archetype) still
 * plays the same turn.
 */
import { describe, expect, it } from 'vitest'
import { findUnit } from '../../battleState'
import { distance } from '../../grid'
import { makeTestBattle } from '../../tests/testBattle'
import { bossUnit, enemyUnit } from '../../enemies/enemyUnits'
import type { BattleUnit } from '../../units'
import { decideTurn } from '../decideTurn'
import { nextMode } from '../modes/stateMachine'
import { chooseTarget } from '../targeting/targeting'
import { makePlayer, mapWithGaps } from './testAi'

/** An enemy of a kind from enemies.ts, standing on a tile. */
const enemyAt = (kind: string, x: number, y: number) => enemyUnit(kind, 'e1', { x, y })

/** A boss from BOSSES, standing on a tile (party of 2, full HP). */
const bossAt = (villain: string, x: number, y: number) => bossUnit(villain, 2, 0, { x, y })

/** The same unit as it would load from a save made before archetypes: its tags, but no archetype. */
const fromOldSave = (unit: BattleUnit): BattleUnit => ({ ...unit, ai: { tags: [...unit.ai!.tags], mode: unit.ai!.mode } })

describe('Mobile, Attacks Weak, Single Target (the drakes, the chaos siren, the mounted undead knight)', () => {
  it('swoops past a closer, tougher hero onto the easiest kill', () => {
    const tank = makePlayer('tank', 5, 0, { hp: 20, defense: 6 })
    const mage = makePlayer('mage', 2, 3, { hp: 8, defense: 0 })
    const plan = decideTurn(makeTestBattle([tank, mage, enemyAt('fire_drake', 7, 2)]), 'e1')
    expect(plan).toMatchObject({ mode: 'attacking', targetId: 'mage' })
  })

  it('a drake flies over a wall of mountains that stops everyone on foot', () => {
    // Column 3 is all mountains: the only way across is over it.
    const map = mapWithGaps([])
    const mage = makePlayer('mage', 0, 2, { hp: 8, defense: 0 })
    const drake = enemyAt('ice_drake', 5, 2)
    const plan = decideTurn(makeTestBattle([mage, drake], { map }), 'e1')
    expect(plan.moveTo.x).toBeLessThan(3)
    expect(plan.targetId).toBe('mage')
    const walker = { ...drake, flies: false }
    expect(decideTurn(makeTestBattle([mage, walker], { map }), 'e1').moveTo.x).toBeGreaterThan(3)
  })

  it('the chaos siren runs once badly hurt (her extra coward tag)', () => {
    const siren = { ...enemyAt('chaos_siren', 6, 2), hp: 2 }
    expect(nextMode(makeTestBattle([makePlayer('a1', 4, 2), siren]), siren)).toBe('fleeing')
  })
})

describe('Mobile, Attacks Wounded, Single Target (bone hounds, spiders)', () => {
  it('goes for the hero with the least HP left, even in heavy armor', () => {
    const plated = makePlayer('plate', 1, 5, { hp: 4, defense: 6 })
    const healthy = makePlayer('robe', 5, 0, { hp: 20, defense: 0 })
    const spider = enemyAt('giant_spider', 7, 0)
    expect(chooseTarget(makeTestBattle([plated, healthy, spider]), spider)?.id).toBe('plate')
  })
})

describe('Guards, Attacks Nearest, Single Target (the tanks)', () => {
  it('guards its archer instead of charging', () => {
    const archer = enemyUnit('skeleton_archer', 'e2', { x: 7, y: 2 })
    expect(nextMode(makeTestBattle([makePlayer('a1', 0, 2), enemyAt('armored_skeleton', 6, 2), archer]), enemyAt('armored_skeleton', 6, 2))).toBe('guarding')
  })
})

describe('Keeps Distance, Attacks Nearest, Single Target (archers, riflemen, mages)', () => {
  it('shoots from range, and backs off when a hero gets right next to it', () => {
    const archer = enemyAt('skeleton_archer', 6, 2)
    expect(nextMode(makeTestBattle([makePlayer('a1', 2, 2), archer]), archer)).toBe('shooting')
    expect(nextMode(makeTestBattle([makePlayer('a1', 5, 2), archer]), archer)).toBe('kiting')
  })
})

describe('Charges, Attacks Nearest, Single Target (Dr Warmachine)', () => {
  it('rolls in at the nearest hero though its gun reaches far', () => {
    const battle = makeTestBattle([makePlayer('a1', 0, 2), bossAt('Dr Warmachine', 7, 2)])
    const plan = decideTurn(battle, 'boss')
    expect(plan.mode).toBe('charging')
    expect(distance(plan.moveTo, { x: 0, y: 2 })).toBeLessThan(7)
  })
})

describe('Steady, Attacks Biggest Group, Area (Naeruhn)', () => {
  it('breathes fire on two heroes standing together', () => {
    const battle = makeTestBattle([bossAt('Naeruhn', 2, 2), makePlayer('a1', 3, 2), makePlayer('a2', 4, 3)])
    expect(decideTurn(battle, 'boss').breath).toBeDefined()
  })
})

describe('Steady, Heals Allies, Single Target (bone priests)', () => {
  it('heals a badly hurt ally', () => {
    const hurt = { ...enemyUnit('skeleton', 'e2', { x: 6, y: 2 }), hp: 2 }
    const plan = decideTurn(makeTestBattle([makePlayer('a1', 0, 0), enemyAt('bone_priest', 7, 2), hurt]), 'e1')
    expect(plan).toMatchObject({ targetId: 'e2', spell: 'heal' })
  })
})

describe('Steady, Attacks Nearest, Single Target (skeletons and the like)', () => {
  it('walks at the nearest hero and hits them', () => {
    const plan = decideTurn(makeTestBattle([makePlayer('near', 5, 2), makePlayer('far', 0, 0), enemyAt('skeleton', 7, 2)]), 'e1')
    expect(plan).toMatchObject({ mode: 'attacking', targetId: 'near' })
  })
})

describe('an enemy from a save made before archetypes', () => {
  /** A small fight with two heroes, so targeting has a choice to make. */
  const heroes = () => [makePlayer('tank', 5, 2, { hp: 20, defense: 6 }), makePlayer('mage', 1, 4, { hp: 8, defense: 0 })]

  it('plays exactly the same turn as one built today, for every kind of enemy', () => {
    for (const kind of ['fire_drake', 'chaos_siren', 'bone_hound', 'spearman', 'skeleton_archer', 'bone_priest', 'grave_worm', 'skeleton']) {
      const today = enemyAt(kind, 7, 2)
      const now = decideTurn(makeTestBattle([...heroes(), today]), 'e1')
      const before = decideTurn(makeTestBattle([...heroes(), fromOldSave(today)]), 'e1')
      expect(before, kind).toEqual(now)
    }
  })

  it('has no archetype to show, but keeps its tags', () => {
    const old = fromOldSave(enemyAt('fire_drake', 7, 2))
    const battle = makeTestBattle([makePlayer('a1', 0, 0), old])
    expect(findUnit(battle, 'e1')!.ai).toEqual({ tags: ['hunter'], mode: 'attacking' })
  })
})
