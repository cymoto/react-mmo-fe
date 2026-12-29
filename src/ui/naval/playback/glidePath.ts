/**
 * glidePath: plain functions for a ship gliding along its course (a sail event),
 * one tile at a time. Given how long the glide has been going, they say where the
 * ship is (a tile position with fractions, like x 6.5 = half way between tiles 6 and 7),
 * which way it faces, and which side its side-on picture shows (it turns on a left or
 * right step and keeps the side it showed on an up or down step, see src/naval/shownSide.ts). The drawing is in ShipGlide.tsx; being plain functions,
 * these are tested without drawing anything.
 */
import { directionBetween, type Facing } from '../../../naval/facing'
import type { SailEvent } from '../../../naval/events'
import { shownSideAfter, type ShownSide } from '../../../naval/shownSide'

/** Where the gliding ship is: x and y in tiles (with fractions between tiles), the way it faces, and the side its picture shows. */
export interface GlidePose {
  x: number
  y: number
  facing: Facing
  shownSide: ShownSide
}

/** The side the picture showed before the ship set off (right for a sail recorded before ships were drawn side-on; ShipGlide fills that in from the ship). */
const startSideOf = (sail: SailEvent): ShownSide => {
  return sail.startSide ?? 'right'
}

/** The ship before it moves: on the course's first tile, facing and showing the side it had when it set off. */
const startPose = (sail: SailEvent): GlidePose => {
  return { ...sail.path[0], facing: sail.startFacing, shownSide: startSideOf(sail) }
}

/** How many steps the course has (a path has one more tile than steps: its first tile is where the ship starts). */
const stepCount = (sail: SailEvent): number => {
  return Math.max(0, sail.path.length - 1)
}

/** How long the whole glide takes, in milliseconds: the time per tile for every step. */
export const glideMs = (sail: SailEvent, msPerTile: number): number => {
  return stepCount(sail) * msPerTile
}

/**
 * Where the ship is `elapsedMs` into its glide. Each step takes `msPerTile`; part way
 * through a step it's part way between the two tiles, facing that step's way (so it
 * turns at the start of each step; its picture flips then too if the step is left or right). Once the time is up it's on the last tile.
 */
export const glidePose = (sail: SailEvent, elapsedMs: number, msPerTile: number): GlidePose => {
  const steps = stepCount(sail)
  // Not started yet (or no steps at all): still on its first tile, facing the way it set off.
  // The browser's animation clock can report a first frame a touch before the glide began, so the
  // time can be just under 0 (or not a number): treat that as "not started", never as a step before the first.
  // (With no time per tile at all, reduced motion, it jumps straight to the end below.)
  if (steps === 0 || (msPerTile > 0 && !(elapsedMs >= 0))) return startPose(sail)
  // How many steps it has sailed so far, with a fraction (2.5 = two steps and half the third), never past the end.
  const progress = msPerTile > 0 ? Math.min(steps, elapsedMs / msPerTile) : steps
  // The step it's on now (the last one once it has arrived), and how far along that step it is (0 to 1).
  const step = Math.min(steps - 1, Math.floor(progress))
  const along = progress - step
  const from = sail.path[step]
  const to = sail.path[step + 1]
  // The picture turns at the start of a step too: the side after every step up to and including this one.
  const shownSide = shownSideAfter(startSideOf(sail), sail.path.slice(0, step + 2))
  return { x: from.x + (to.x - from.x) * along, y: from.y + (to.y - from.y) * along, facing: directionBetween(from, to), shownSide }
}
