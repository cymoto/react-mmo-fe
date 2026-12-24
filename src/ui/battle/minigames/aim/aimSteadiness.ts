/**
 * How steady a shooter's aim is on the aiming card (see AimCard.tsx and
 * crosshair.ts): how far the crosshair drifts this shot (aimShake), and how
 * smooth and focused it is (steadyingOf). Plain functions, so they can be
 * tested without a screen. The numbers are in src/config/aimingGame.ts.
 */
import {
  TROOP_AIM_SHAKE,
  DEFAULT_STEADY_STAT,
  STEADY_STAT_BY_AMMO,
  BRACED_MOVED_SHAKE,
  BRACED_STILL_SHAKE,
  SMOOTH_MAX,
  SMOOTH_PER_WISDOM,
  FOCUS_MAX,
  FOCUS_PER_WISDOM,
  POINT_BLANK_SHAKE,
  STEADY_MAX,
  STEADY_PER_POINT,
} from '../../../../config/aimingGame'
import { distance } from '../../../../battle/grid'
import { troopKindOf } from '../../../../battle/garrison/troops'
import { hasDetermination } from '../../../../battle/statusEffects/determination'
import type { BattleUnit } from '../../../../battle/units'
import { DETERMINATION_AIM_SHAKE } from '../../../../config/miracles'
import { gearInfo, isGearId } from '../../../../gear/gearCatalog'

/** How smooth and focused the crosshair is (from the shooter's Wisdom, see aimSmoothing and aimFocus). Both 0 when left out. */
export interface Steadying {
  smooth?: number
  focus?: number
}

/** The shooter's steadying for a new path: how smooth and how focused (both from Wisdom). */
export function steadyingOf(shooter: BattleUnit): Steadying {
  return { smooth: aimSmoothing(shooter), focus: aimFocus(shooter) }
}

/**
 * How shaky this shot is, as a multiplier on how far the crosshair drifts (1 = as usual).
 * The numbers are in src/config/aimingGame.ts, and they multiply together:
 * - the shooter's Wisdom makes it a little smaller (aimSteadiness);
 * - a braced weapon (the musket) is steadier if the shooter hasn't walked this turn, a lot shakier if they have;
 * - a target right next to the shooter is harder to aim at (point blank);
 * - the Determination miracle steadies it (DETERMINATION_AIM_SHAKE in src/config/miracles.ts).
 */
export function aimShake(shooter: BattleUnit, target: BattleUnit): number {
  return (1 - aimSteadiness(shooter)) * bracedShake(shooter) * pointBlankShake(shooter, target) * determinationShake(shooter) * troopShake(shooter)
}

/** A garrison troop's own easing from TROOP_AIM_SHAKE (the riflemen aim easier), otherwise 1. */
function troopShake(shooter: BattleUnit): number {
  const kind = troopKindOf(shooter.id)
  return (kind && TROOP_AIM_SHAKE[kind]) ?? 1
}

/** DETERMINATION_AIM_SHAKE while the shooter has the Determination miracle, otherwise 1. */
function determinationShake(shooter: BattleUnit): number {
  return hasDetermination(shooter) ? DETERMINATION_AIM_SHAKE : 1
}

/** A braced weapon's multiplier: steadier standing still, shakier after walking. 1 for every other weapon. */
function bracedShake(shooter: BattleUnit): number {
  const weapon = shooter.weapon
  if (!weapon || !isGearId(weapon) || !gearInfo(weapon).bracedAim) return 1
  return shooter.moved ? BRACED_MOVED_SHAKE : BRACED_STILL_SHAKE
}

/** POINT_BLANK_SHAKE for a target on the very next tile, otherwise 1. */
function pointBlankShake(shooter: BattleUnit, target: BattleUnit): number {
  return distance(shooter.tile, target.tile) <= 1 ? POINT_BLANK_SHAKE : 1
}

// The shooter's steadying stat (the numbers are in src/config/aimingGame.ts):
// Agility for bows and crossbows, Wisdom for every other ranged weapon (STEADY_STAT_BY_AMMO).
// (A unit's resistance is its Wisdom, see battle/units.ts.)

/** The points of the stat that steadies this shooter's aim: Agility for weapons that fire arrows, else Wisdom. */
function steadyPoints(shooter: BattleUnit): number {
  const ammo = ammoKindOf(shooter)
  const stat = (ammo ? STEADY_STAT_BY_AMMO[ammo] : undefined) ?? DEFAULT_STEADY_STAT
  return stat === 'agility' ? shooter.agility : shooter.resistance
}

/** What the shooter's weapon fires: its own ammo if it carries some, otherwise the weapon's (garrison troops carry none). */
function ammoKindOf(shooter: BattleUnit): string | null {
  if (shooter.ammo) return shooter.ammo.kind
  const weapon = shooter.weapon
  return weapon && isGearId(weapon) ? (gearInfo(weapon).ammo?.kind ?? null) : null
}

/** A share that grows by `perPoint` for each point of the shooter's steadying stat, from 0 up to `max`. */
function perWisdom(shooter: BattleUnit, perPoint: number, max: number): number {
  return Math.min(max, Math.max(0, steadyPoints(shooter)) * perPoint)
}

/** How much less far the crosshair drifts, from 0 up to STEADY_MAX (Agility for bows, Wisdom for the rest). */
export function aimSteadiness(shooter: BattleUnit): number {
  return perWisdom(shooter, STEADY_PER_POINT, STEADY_MAX)
}

/** How much less random the crosshair's wander is, from 0 up to SMOOTH_MAX. */
export function aimSmoothing(shooter: BattleUnit): number {
  return perWisdom(shooter, SMOOTH_PER_WISDOM, SMOOTH_MAX)
}

/** How far toward the target the crosshair is pulled while it lingers there, from 0 up to FOCUS_MAX. */
export function aimFocus(shooter: BattleUnit): number {
  return perWisdom(shooter, FOCUS_PER_WISDOM, FOCUS_MAX)
}
