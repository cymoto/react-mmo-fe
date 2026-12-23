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
import { CROSSHAIR_REACH, CROSSHAIR_SPEED_JITTER, CROSSHAIR_WAVES, HIT_RADIUS, STEADY_MAX, STEADY_PER_POINT } from '../../config/aimingGame'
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
  /** How far it can drift from the middle (in target sizes): CROSSHAIR_REACH, less for a steady shooter. */
  reach: number
}

/**
 * A new path for one shot, from a source of random numbers from 0 to 1 (the card uses
 * Math.random, which is fine here: the path is only for show, and the rules judge where the shot went).
 */
export function randomCrosshairPath(random: () => number, steadiness = 0): CrosshairPath {
  return { x: randomWaves(random), y: randomWaves(random), reach: CROSSHAIR_REACH * (1 - steadiness) }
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
