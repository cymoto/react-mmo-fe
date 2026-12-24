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
 * waves) added together (see aimWaves.ts). The shooter's Wisdom makes that
 * wander smaller (steadier), smoother, and keeps pulling it back
 * onto the target, where it lingers a while (focus). The target moves too
 * (see targetPath.ts), and the shot is judged from where the target is.
 */
import type { BattleUnit } from '../../../../battle/units'
import {
  DEFAULT_STEADY_STAT,
  STEADY_STAT_BY_AMMO,
  BRACED_MOVED_SHAKE,
  BRACED_STILL_SHAKE,
  SMOOTH_MAX,
  SMOOTH_PER_WISDOM,
  CROSSHAIR_REACH,
  CROSSHAIR_SPEED_JITTER,
  CROSSHAIR_WAVES,
  FOCUS_LINGER,
  FOCUS_MAX,
  FOCUS_PER_SECOND,
  FOCUS_PER_WISDOM,
  HIT_RADIUS,
  POINT_BLANK_SHAKE,
  SECOND_SHOT_HIT_SCALE,
  STEADY_MAX,
  STEADY_PER_POINT,
} from '../../../../config/aimingGame'
import { distance } from '../../../../battle/grid'
import { hasDetermination } from '../../../../battle/determination'
import { DETERMINATION_AIM_SHAKE } from '../../../../config/miracles'
import { gearInfo, isGearId } from '../../../../gear/gearCatalog'
import { jitteredWave, waveSum, type AimPoint, type Wave } from './aimWaves'

// AimPoint lives in aimWaves.ts now; passed on from here so older imports keep working.
export type { AimPoint }

/** The crosshair's whole path for one shot: the waves for each axis, how far it drifts, and how it settles on the target. */
export interface CrosshairPath {
  x: Wave[]
  y: Wave[]
  /** How far it can drift from the middle (in target sizes): CROSSHAIR_REACH times the shot's shake (see aimShake). */
  reach: number
  /** How far toward the target it's pulled while lingering there, from 0 (not at all) to FOCUS_MAX (see aimFocus). */
  focus: number
  /** Where in its come-back-to-the-target swing it starts (0 to 1). */
  focusPhase: number
}

/** How smooth and focused the crosshair is (from the shooter's Wisdom, see aimSmoothing and aimFocus). Both 0 when left out. */
export interface Steadying {
  smooth?: number
  focus?: number
}

/**
 * A new path for one shot, from a source of random numbers from 0 to 1 (the card uses
 * Math.random, which is fine here: the path is only for show, and the rules judge where the shot went).
 * `shake` multiplies how far it drifts (see aimShake); `steadying` smooths and focuses it.
 */
export function randomCrosshairPath(random: () => number, shake = 1, steadying: Steadying = {}): CrosshairPath {
  const smooth = steadying.smooth ?? 0
  return {
    x: randomWaves(random, smooth),
    y: randomWaves(random, smooth),
    reach: CROSSHAIR_REACH * shake,
    focus: steadying.focus ?? 0,
    focusPhase: random(),
  }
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

/** The crosshair's place measured from the target where it is now (the shot is judged from the target, wherever it moved to). */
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

// ---------------------------------------------------------------------------
// The shooter's steadying stat (the numbers are in src/config/aimingGame.ts):
// Agility for bows and crossbows, Wisdom for every other ranged weapon (STEADY_STAT_BY_AMMO).
// (A unit's resistance is its Wisdom, see battle/units.ts.)
// ---------------------------------------------------------------------------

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

/**
 * One axis's waves: each configured wave, starting at a random place in its swing, a little faster
 * or slower than set. `smooth` (0 to 1) takes that share off the quick waves (it goes into the big
 * slow first one, so the shares still add up to 1) and off the random speed nudge.
 */
function randomWaves(random: () => number, smooth: number): Wave[] {
  const jitter = CROSSHAIR_SPEED_JITTER * (1 - smooth)
  const quickShares = CROSSHAIR_WAVES.slice(1).map((wave) => wave.share * (1 - smooth))
  const slowShare = 1 - quickShares.reduce((sum, share) => sum + share, 0)
  return CROSSHAIR_WAVES.map(({ perSecond }, i) => jitteredWave(random, i === 0 ? slowShare : quickShares[i - 1], perSecond, jitter))
}

/**
 * Where the crosshair's free wander is `elapsedMs` after the card opened (crosshairOver adds the pull toward the target). `speed` makes it drift faster (above 1)
 * or slower (below 1): the card passes CROSSHAIR_SPEED divided by the fight speed setting's time.
 */
export function crosshairAt(path: CrosshairPath, elapsedMs: number, speed: number): AimPoint {
  const seconds = (elapsedMs / 1000) * speed
  return { x: path.reach * waveSum(path.x, seconds), y: path.reach * waveSum(path.y, seconds) }
}

/**
 * How strongly the crosshair is pulled toward the target `elapsedMs` in, from 0 (wandering) to the
 * path's focus (lingering). It follows one slow wave, FOCUS_PER_SECOND swings a second, made
 * steeper by FOCUS_LINGER and cut off at 0 and 1: so it lingers at full pull for a while, drifts
 * off, wanders free for a while, and drifts back.
 */
export function focusAt(path: CrosshairPath, elapsedMs: number, speed: number): number {
  if (path.focus <= 0) return 0
  const seconds = (elapsedMs / 1000) * speed
  const swing = Math.sin(2 * Math.PI * (FOCUS_PER_SECOND * seconds + path.focusPhase))
  // 0.5 + LINGER x swing: above 1 (full pull) or below 0 (no pull) for most of the swing, sliding between in the middle.
  const pull = Math.min(1, Math.max(0, 0.5 + FOCUS_LINGER * swing))
  return path.focus * pull
}

/**
 * Where the crosshair is `elapsedMs` in, with the target at `target`: its wander pulled toward
 * the target by focusAt (part of the way, never all of it). This is what the card draws and fires.
 */
export function crosshairOver(path: CrosshairPath, target: AimPoint, elapsedMs: number, speed: number): AimPoint {
  const wander = crosshairAt(path, elapsedMs, speed)
  const pull = focusAt(path, elapsedMs, speed)
  return { x: wander.x + (target.x - wander.x) * pull, y: wander.y + (target.y - wander.y) * pull }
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
