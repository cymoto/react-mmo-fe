/**
 * The waves the aiming card moves things with: the crosshair (crosshair.ts)
 * and the target (targetPath.ts) each follow a few slow waves (sine waves)
 * added together on each axis. One wave alone would swing back and forth like
 * a pendulum; a big slow one plus smaller quicker ones, at speeds that don't
 * line up, wander about smoothly and don't repeat for a long while.
 *
 * Places are measured in "target sizes" from the middle of the target's spot:
 * x goes right and y goes down (as on the screen), and 1 is the width of the
 * target's picture, so 0.5 is its edge.
 */

/** A place on the card, in target sizes from the middle of the target's spot. */
export interface AimPoint {
  x: number
  y: number
}

/** One wave of a path on one axis. */
export interface Wave {
  /** How much of the path's reach this wave covers (a path's shares add up to 1). */
  share: number
  /** How many times a second it swings back and forth, at normal speed. */
  perSecond: number
  /** Where in its swing it starts, as a share of one swing (0 to 1). */
  phase: number
}

/**
 * A wave starting at a random place in its swing, its speed nudged up or down by up to `jitter`
 * (0.2 = 20%) at random. `random` gives numbers from 0 to 1.
 */
export const jitteredWave = (random: () => number, share: number, perSecond: number, jitter: number): Wave => {
  // random() * 2 - 1 is -1 to 1, so the speed is nudged anywhere from -jitter to +jitter.
  const nudge = 1 + (random() * 2 - 1) * jitter
  return { share, perSecond: perSecond * nudge, phase: random() }
}

/** The waves added up `seconds` in, from -1 to 1 (each sine is -1 to 1, and the shares add up to 1). Times the reach, it's the place. */
export const waveSum = (waves: readonly Wave[], seconds: number): number => {
  // A whole swing is 2 x pi in radians, so a wave at `perSecond` goes perSecond x 2 x pi radians a second.
  return waves.reduce((sum, wave) => sum + wave.share * Math.sin(2 * Math.PI * (wave.perSecond * seconds + wave.phase)), 0)
}
