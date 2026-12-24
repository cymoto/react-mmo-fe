import { describe, expect, it } from 'vitest'
import {
  BRACED_MOVED_SHAKE,
  BRACED_STILL_SHAKE,
  POINT_BLANK_SHAKE,
  SMOOTH_MAX,
  SMOOTH_PER_WISDOM,
  FOCUS_MAX,
  FOCUS_PER_WISDOM,
  STEADY_MAX,
  STEADY_PER_POINT,
  TROOP_AIM_SHAKE,
} from '../../../../../config/aimingGame'
import type { BattleUnit } from '../../../../../battle/units'
import { DETERMINATION_AIM_SHAKE } from '../../../../../config/miracles'
import { aimFocus, aimShake, aimSmoothing, aimSteadiness } from '../aimSteadiness'

describe("the shooter's steadying stat: Agility for bows, Wisdom for every other ranged weapon", () => {
  const shooter = (weapon: string, wisdom: number, agility = 0) => ({ weapon, resistance: wisdom, agility }) as unknown as BattleUnit

  it('steadies guns and knives a little per point of Wisdom', () => {
    expect(aimSteadiness(shooter('musket', 5))).toBeCloseTo(5 * STEADY_PER_POINT)
    expect(aimSteadiness(shooter('throwing-knives', 3))).toBeCloseTo(3 * STEADY_PER_POINT)
    expect(aimSteadiness(shooter('musket', 0, 9))).toBe(0)
  })

  it('steadies bows and crossbows a little per point of Agility, not Wisdom', () => {
    expect(aimSteadiness(shooter('hunting-bow', 0, 4))).toBeCloseTo(4 * STEADY_PER_POINT)
    expect(aimSteadiness(shooter('hand-crossbow', 0, 2))).toBeCloseTo(2 * STEADY_PER_POINT)
    expect(aimSteadiness(shooter('hunting-bow', 9, 0))).toBe(0)
  })

  it('smooths and focuses the crosshair a little per point of the same stat', () => {
    expect(aimSmoothing(shooter('hunting-bow', 0, 4))).toBeCloseTo(4 * SMOOTH_PER_WISDOM)
    expect(aimSmoothing(shooter('hunting-bow', 4, 0))).toBe(0)
    expect(aimFocus(shooter('musket', 4))).toBeCloseTo(4 * FOCUS_PER_WISDOM)
    expect(aimFocus(shooter('hunting-bow', 0, 4))).toBeCloseTo(4 * FOCUS_PER_WISDOM)
  })

  it('never more than the caps, so aiming stays a challenge', () => {
    expect(aimSteadiness(shooter('musket', 500))).toBe(STEADY_MAX)
    expect(aimSmoothing(shooter('musket', 500))).toBe(SMOOTH_MAX)
    expect(aimFocus(shooter('musket', 500))).toBe(FOCUS_MAX)
    expect(aimFocus(shooter('musket', -3))).toBe(0)
  })
})

describe('aimShake: how far the crosshair drifts, as a multiplier', () => {
  const unit = (overrides: Record<string, unknown>) =>
    ({ weapon: 'hunting-bow', ammo: { kind: 'arrows', perAttack: 1 }, resistance: 0, agility: 0, moved: false, tile: { x: 0, y: 0 }, ...overrides }) as unknown as BattleUnit
  const farTarget = unit({ tile: { x: 3, y: 0 } })

  it('is 1 for a plain shot from afar', () => {
    expect(aimShake(unit({}), farTarget)).toBe(1)
  })

  it('a musket is steadier standing still and a lot shakier after walking', () => {
    const musket = { weapon: 'musket', ammo: { kind: 'gunpowder', perAttack: 1 } }
    expect(aimShake(unit(musket), farTarget)).toBeCloseTo(BRACED_STILL_SHAKE)
    expect(aimShake(unit({ ...musket, moved: true }), farTarget)).toBeCloseTo(BRACED_MOVED_SHAKE)
  })

  it('a target right next to the shooter is harder', () => {
    expect(aimShake(unit({}), unit({ tile: { x: 1, y: 0 } }))).toBeCloseTo(POINT_BLANK_SHAKE)
  })

  it('Determination (the miracle) steadies it by its own factor', () => {
    expect(aimShake(unit({ determinationTurns: 2 }), farTarget)).toBeCloseTo(DETERMINATION_AIM_SHAKE)
    expect(aimShake(unit({ determinationTurns: 0 }), farTarget)).toBe(1)
  })

  it('for a bow, Agility makes it smaller and Wisdom does not', () => {
    expect(aimShake(unit({ agility: 5 }), farTarget)).toBeCloseTo(1 - 5 * STEADY_PER_POINT)
    expect(aimShake(unit({ resistance: 5 }), farTarget)).toBe(1)
  })

  it('a garrison rifleman troop aims steadier than a hero with the same musket', () => {
    const musket = { weapon: 'musket', ammo: { kind: 'gunpowder', perAttack: 1 } }
    const hero = aimShake(unit(musket), farTarget)
    const rifleman = aimShake(unit({ ...musket, id: 'troop-rifleman-1' }), farTarget)
    expect(rifleman).toBeCloseTo(hero * TROOP_AIM_SHAKE.rifleman!)
    expect(rifleman).toBeLessThan(hero)
    // A troop with no entry (like the mortarman) aims like a hero.
    expect(aimShake(unit({ ...musket, id: 'troop-mortarman-1' }), farTarget)).toBeCloseTo(hero)
  })
})
