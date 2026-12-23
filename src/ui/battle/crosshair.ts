/**
 * The crosshair of the aiming game (see AimCard.tsx): where it is at each
 * moment, whether it's over the target, and when time is up. Plain
 * functions, so they can be tested without a screen.
 *
 * Places are measured in "target sizes" from the middle of the target's
 * picture: x goes right and y goes down (as on the screen), and 1 is the
 * width of the picture, so 0.5 is its edge.
 *
 * How it drifts: on each axis the crosshair follows a few slow waves (sine
 * waves) added together. One wave alone would swing back and forth like a
 * pendulum; a big slow one plus a small quicker one, at speeds that don't
 * line up, wander about smoothly and don't repeat for a long while.
 */
import type { BattleUnit } from '../../battle/units'
import {
  BRACED_MOVED_SHAKE,
  BRACED_STILL_SHAKE,
  CROSSHAIR_REACH,
  CROSSHAIR_SPEED_JITTER,
  CROSSHAIR_WAVES,
  HIT_RADIUS,
  POINT_BLANK_SHAKE,
  SECOND_SHOT_HIT_SCALE,
  STEADY_MAX,
  STEADY_PER_POINT,
  TARGET_SWAY_MAX,
  TARGET_SWAY_PER_AGILITY,
  TARGET_SWAY_PER_SECOND,
} from '../../config/aimingGame'
import { distance } from '../../battle/grid'
import { hasDetermination } from '../../battle/determination'
import { DETERMINATION_AIM_SHAKE } from '../../config/miracles'
import { gearInfo, isGearId } from '../../gear/gearCatalog'

/** A place over the target, in target sizes from its middle. */
export interface AimPoint {
  x: number
  y: number
}

/** One wave of the drift on one axis. */
interface Wave {
  /** How much of CROSSHAIR_REACH this wave covers. */
  share: number
  /** How many times a second it swings back and forth, at normal speed. */
  perSecond: number
  /** Where in its swing it starts, as a share of one swing (0 to 1). */
  phase: number
}

/** The waves for each axis: the crosshair's whole path for one shot. */
export interface CrosshairPath {
  x: Wave[]
  y: Wave[]
  /** How far it can drift from the middle (in target sizes): CROSSHAIR_REACH times the shot's shake (see aimShake). */
  reach: number
}

/**
 * A new path for one shot, from a source of random numbers from 0 to 1 (the card uses
 * Math.random, which is fine here: the path is only for show, and the rules judge where the shot went).
 */
export function randomCrosshairPath(random: () => number, shake = 1): CrosshairPath {
  return { x: randomWaves(random), y: randomWaves(random), reach: CROSSHAIR_REACH * shake }
}

/**
 * How shaky this shot is, as a multiplier on how far the crosshair drifts (1 = as usual).
 * The numbers are in src/config/aimingGame.ts, and they multiply together:
 * - a steady stat (Wisdom for guns, Agility for bows) makes it a little smaller (aimSteadiness);
 * - a braced weapon (the musket) is steadier if the shooter hasn't walked this turn, a lot shakier if they have;
 * - a target right next to the shooter is harder to aim at (point blank);
 * - the Determination miracle steadies it (DETERMINATION_AIM_SHAKE in src/config/miracles.ts).
 */
export function aimShake(shooter: BattleUnit, target: BattleUnit): number {
  return (1 - aimSteadiness(shooter)) * bracedShake(shooter) * pointBlankShake(shooter, target) * determinationShake(shooter)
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

/** How far a ring a shot has to land in counts as a hit: wider on the second shot (see src/config/aimingGame.ts). */
export function hitRadius(second: boolean): number {
  return second ? HIT_RADIUS * SECOND_SHOT_HIT_SCALE : HIT_RADIUS
}

// ---------------------------------------------------------------------------
// The target swaying (a nimble target moves about while it's aimed at)
// ---------------------------------------------------------------------------

/** How a target sways: how far from its spot (in target sizes) and where in its swing it starts (0 to 1). */
export interface TargetSway {
  reach: number
  phase: number
}

/** How far the target sways: more with more Agility, up to TARGET_SWAY_MAX. */
export function swayReach(target: BattleUnit): number {
  return Math.min(TARGET_SWAY_MAX, Math.max(0, target.agility) * TARGET_SWAY_PER_AGILITY)
}

/** A sway for this target, starting at a random place in its swing (the card uses Math.random: it's only for show). */
export function randomSway(random: () => number, target: BattleUnit): TargetSway {
  return { reach: swayReach(target), phase: random() }
}

/**
 * Where the swaying target is `elapsedMs` after the card opened, as an offset from its spot:
 * mostly side to side, with a little bob up and down at twice the speed.
 */
export function swayAt(sway: TargetSway, elapsedMs: number, speed: number): AimPoint {
  const turns = (elapsedMs / 1000) * speed * TARGET_SWAY_PER_SECOND + sway.phase
  return { x: sway.reach * Math.sin(2 * Math.PI * turns), y: sway.reach * 0.25 * Math.sin(4 * Math.PI * turns) }
}

/** The crosshair's place measured from the target where it is now (the shot is judged from the target). */
export function relativeTo(point: AimPoint, targetOffset: AimPoint): AimPoint {
  return { x: point.x - targetOffset.x, y: point.y - targetOffset.y }
}

// ---------------------------------------------------------------------------
// The tree in front of a target in a forest
// ---------------------------------------------------------------------------

/** Which side of the target the tree stands on, or null when there's no tree. */
export type TreeSide = 'left' | 'right' | null

/** The quarter of the target's width the tree covers, from its edge in: -0.5 to -0.25 on the left, 0.25 to 0.5 on the right. */
export function treeBand(side: 'left' | 'right'): { from: number; to: number } {
  return side === 'left' ? { from: -0.5, to: -0.25 } : { from: 0.25, to: 0.5 }
}

/** True if a shot at `point` (measured from the target's spot, where the tree stands) hits the tree. */
export function hitsTree(point: AimPoint, side: TreeSide): boolean {
  if (!side) return false
  const band = treeBand(side)
  return point.x >= band.from && point.x <= band.to
}

/**
 * How much steadier this shooter's aim is, from 0 (not at all) up to STEADY_MAX:
 * Wisdom steadies guns (weapons that use gunpowder), Agility steadies bows (weapons
 * that use arrows), a little per point (see src/config/aimingGame.ts). Other weapons get none.
 * (A unit's resistance is its Wisdom, see battle/units.ts.)
 */
export function aimSteadiness(shooter: BattleUnit): number {
  const ammo = ammoKindOf(shooter)
  const stat = ammo === 'gunpowder' ? shooter.resistance : ammo === 'arrows' ? shooter.agility : 0
  return Math.min(STEADY_MAX, Math.max(0, stat) * STEADY_PER_POINT)
}

/** What the shooter's weapon fires: its own ammo if it carries some, otherwise the weapon's (garrison troops carry none). */
function ammoKindOf(shooter: BattleUnit): string | null {
  if (shooter.ammo) return shooter.ammo.kind
  const weapon = shooter.weapon
  return weapon && isGearId(weapon) ? (gearInfo(weapon).ammo?.kind ?? null) : null
}

/** One axis's waves: each configured wave, starting at a random place in its swing, a little faster or slower than set. */
function randomWaves(random: () => number): Wave[] {
  return CROSSHAIR_WAVES.map(({ share, perSecond }) => {
    // random() * 2 - 1 is -1 to 1, so the speed is nudged anywhere from -JITTER to +JITTER.
    const nudge = 1 + (random() * 2 - 1) * CROSSHAIR_SPEED_JITTER
    return { share, perSecond: perSecond * nudge, phase: random() }
  })
}

/**
 * Where the crosshair is `elapsedMs` after the card opened. `speed` makes it drift faster (above 1)
 * or slower (below 1): the card passes CROSSHAIR_SPEED divided by the fight speed setting's time.
 */
export function crosshairAt(path: CrosshairPath, elapsedMs: number, speed: number): AimPoint {
  const seconds = (elapsedMs / 1000) * speed
  return { x: path.reach * waveSum(path.x, seconds), y: path.reach * waveSum(path.y, seconds) }
}

/** The waves added up at that moment, from -1 to 1 (each sine is -1 to 1, and the shares add up to 1). Times the reach, it's the place. */
function waveSum(waves: Wave[], seconds: number): number {
  // A whole swing is 2 x pi in radians, so a wave at `perSecond` goes perSecond x 2 x pi radians a second.
  const total = waves.reduce((sum, wave) => sum + wave.share * Math.sin(2 * Math.PI * (wave.perSecond * seconds + wave.phase)), 0)
  return total
}

/** How far the point is from the middle of the target, in target sizes (straight-line distance). */
export function offCentre(point: AimPoint): number {
  // Math.hypot is the length of the straight line: the square root of x squared plus y squared.
  return Math.hypot(point.x, point.y)
}

/** True if a shot fired now would hit: the crosshair is within HIT_RADIUS of the middle. (The rules check the same, see battle/aimAttempt.ts.) */
export function isOverTarget(point: AimPoint): boolean {
  return offCentre(point) <= HIT_RADIUS
}

/** The same, for this shot: the first shot's ring, or the second shot's wider one. */
export function isInHitRing(point: AimPoint, second: boolean): boolean {
  return offCentre(point) <= hitRadius(second)
}

/** True once the time to fire has run out. */
export function aimTimeUp(elapsedMs: number, limitMs: number): boolean {
  return elapsedMs >= limitMs
}

/** The target's picture is 6 wide and 7 tall (the .fighter box in index.css), so one width is 6/7 of its height. */
const WIDTH_PER_HEIGHT = 6 / 7

/**
 * Where to draw the crosshair inside the target's picture, as CSS left and top percents.
 * Across, 1 target size is the picture's whole width (100%); down, it's the same distance, which is 6/7 of its height.
 */
export function crosshairPlacement(point: AimPoint): { left: string; top: string } {
  return { left: percent(50 + point.x * 100), top: percent(50 + point.y * 100 * WIDTH_PER_HEIGHT) }
}

/** 42.857 becomes "42.86%". */
function percent(value: number): string {
  return `${Math.round(value * 100) / 100}%`
}
