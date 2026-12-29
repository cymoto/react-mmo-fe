/**
 * lossesAsShown: each ship's hull, crew and riflemen as the board should draw them while
 * the last order's events play back.
 *
 * The rules have already done everything (knocked the hull down, killed the men, sunk or
 * taken ships), but n asked that a ship's bars only drop once the playback shows the hit:
 * - a broadside's hull damage comes off a step at a time, as each cannonball that hits lands,
 * - the rifle card's losses come off as the men fall (the target's first, then the shooters'
 *   when the survivors' reply lands),
 * - a boarding's result (the ship taken, or the boarders driven back) shows once the banner
 *   says so,
 * - a ship that sinks stays on the board, where it was hit, until its broadside is over.
 *
 * How it works it out: for most ships it starts from the battle as the rules left it and adds
 * back every loss the playback hasn't shown yet. A ship whose boarding result hasn't shown yet
 * (or that sank) isn't in that battle the way it should look, so it starts from the battle just
 * before the order instead and takes off the losses shown so far.
 *
 * Where each ship sits (it may still be sailing) is worked out after this, by shipsAsShown.ts.
 * A plain function, so it's tested without drawing anything.
 */
import type { BoardingEvent, BroadsideEvent, NavalEvent, SailEvent } from '../../../naval/events'
import { facingOfPath } from '../../../naval/movement'
import { findShip, type NavalBattle } from '../../../naval/navalBattle'
import { shownSideAfter, shownSideOf } from '../../../naval/shownSide'
import type { Ship } from '../../../naval/ships'

/** How far a playback has got. */
export interface PlaybackSoFar {
  /** The battle just before the events happened. */
  before: NavalBattle
  /** Every event of the playback, in order. */
  events: NavalEvent[]
  /** The events still to play, the first one showing (the end of `events`). */
  playing: NavalEvent[]
  /** How many beats of the event showing have played (balls landed, men fallen, result shown; see timing.ts). */
  beats: number
}

/** One event and how many of its beats have played (Infinity once it's over, 0 before it starts). */
interface Step {
  event: NavalEvent
  played: number
}

/** The men and hull a ship loses. */
interface Losses {
  hull: number
  crew: number
  riflemen: number
}

const NO_LOSSES: Losses = { hull: 0, crew: 0, riflemen: 0 }

/** Every cannonball of the broadside in the order fired: true for a hit. A broadside saved without them counts its first `hits` balls as the hits. */
export const ballHits = (event: BroadsideEvent): boolean[] => {
  return event.balls ?? Array.from({ length: event.cannons }, (_, index) => index < event.hits)
}

/** The battle with each ship's hull, crew and riflemen (and any ship sunk or taken) as the playback has shown them so far. */
export const battleWithLossesAsShown = (battle: NavalBattle, soFar: PlaybackSoFar | null): NavalBattle => {
  if (!soFar || soFar.playing.length === 0) return battle
  const steps = stepsOf(soFar)
  const ships = battle.ships.map((ship) => shipAsShown(ship, soFar.before, steps))
  const sinking = soFar.before.ships.filter((ship) => !findShip(battle, ship.id)).flatMap((ship) => sinkingShipAsShown(ship, steps))
  return { ...battle, ships: [...ships, ...sinking] }
}

/** Every event with how many of its beats have played: the ones before the showing one are over, the ones after not started. */
const stepsOf = ({ events, playing, beats }: PlaybackSoFar): Step[] => {
  const showing = events.length - playing.length
  return events.map((event, index) => ({ event, played: index < showing ? Infinity : index === showing ? beats : 0 }))
}

/** A ship still in the battle, with its numbers as shown so far. */
const shipAsShown = (ship: Ship, before: NavalBattle, steps: Step[]): Ship => {
  const earlier = findShip(before, ship.id)
  // Its boarding's result hasn't shown yet: it's still as it was before the order (on its old side), less what's shown.
  if (earlier && steps.some((step) => isBoardingResult(step.event, ship.id) && step.played < 1)) {
    const where = { tile: ship.tile, facing: ship.facing, shownSide: ship.shownSide }
    return withLosses({ ...earlier, ...where }, total(steps, (step) => lossesOf(step.event, ship.id, step.played)), -1)
  }
  // Otherwise: as the rules left it, plus every loss not shown yet.
  const notShown = total(steps, (step) => minus(lossesOf(step.event, ship.id, Infinity), lossesOf(step.event, ship.id, step.played)))
  return isNone(notShown) ? ship : withLosses(ship, notShown, 1)
}

/** A ship that sank in this playback: still drawn, where it was hit, until its broadside is over. Nothing once it is. */
const sinkingShipAsShown = (ship: Ship, steps: Step[]): Ship[] => {
  const sinkingAt = steps.findIndex((step) => step.event.kind === 'broadside' && step.event.sunk && step.event.targetId === ship.id)
  const sinking = steps[sinkingAt]
  if (!sinking || sinking.played === Infinity || sinking.event.kind !== 'broadside') return []
  const shown = withLosses(ship, total(steps, (step) => lossesOf(step.event, ship.id, step.played)), -1)
  return [{ ...shown, ...facingAfterSailing(ship, steps.slice(0, sinkingAt)), tile: sinking.event.to }]
}

/** The way a ship faces (and the side its picture shows) after its last sail among these steps, or as it was with none. */
const facingAfterSailing = (ship: Ship, steps: Step[]): Pick<Ship, 'facing' | 'shownSide'> => {
  const sails = steps.map((step) => step.event).filter((event): event is SailEvent => event.kind === 'sail' && event.shipId === ship.id)
  const last = sails[sails.length - 1]
  if (!last) return { facing: ship.facing, shownSide: ship.shownSide }
  const setOff = { ...ship, facing: last.startFacing }
  return { facing: facingOfPath(setOff, last.path), shownSide: shownSideAfter(last.startSide ?? shownSideOf(ship), last.path) }
}

/** What the ship loses in the event, once `played` of its beats have played. */
const lossesOf = (event: NavalEvent, shipId: string, played: number): Losses => {
  if (event.kind === 'broadside' && event.targetId === shipId) return { ...NO_LOSSES, hull: hullKnockedOff(event, played) }
  if (event.kind !== 'rifles') return NO_LOSSES
  // Beat 1: the target's men fall. Beat 2: the shooter's men fall to the reply.
  if (event.targetId === shipId && played >= 1) return menLost(event.volley)
  if (event.shipId === shipId && played >= 2 && event.reply) return menLost(event.reply)
  return NO_LOSSES
}

/** The hull the balls landed so far knocked off: each ball that hit takes its share of the damage. */
const hullKnockedOff = (event: BroadsideEvent, landed: number): number => {
  if (event.hits === 0) return 0
  const hitsLanded = ballHits(event).slice(0, landed).filter(Boolean).length
  return hitsLanded * (event.damage / event.hits)
}

const menLost = (volley: { riflemenKilled: number; crewKilled: number }): Losses => {
  return { hull: 0, crew: volley.crewKilled, riflemen: volley.riflemenKilled }
}

/** True for a boarding's end (taken or driven back) that the ship was in. */
const isBoardingResult = (event: NavalEvent, shipId: string): event is BoardingEvent => {
  return event.kind === 'boarding' && event.outcome !== 'starts' && (event.shipId === shipId || event.targetId === shipId)
}

/** The ship with the losses taken off (sign -1) or added back (sign 1); never below 0. */
const withLosses = (ship: Ship, losses: Losses, sign: 1 | -1): Ship => {
  const change = (value: number, by: number) => Math.max(0, value + sign * by)
  return { ...ship, hull: change(ship.hull, losses.hull), crew: change(ship.crew, losses.crew), riflemen: change(ship.riflemen, losses.riflemen) }
}

/** The losses of every step added up. */
const total = (steps: Step[], lossesFor: (step: Step) => Losses): Losses => {
  return steps.map(lossesFor).reduce(plus, NO_LOSSES)
}

const plus = (a: Losses, b: Losses): Losses => ({ hull: a.hull + b.hull, crew: a.crew + b.crew, riflemen: a.riflemen + b.riflemen })
const minus = (a: Losses, b: Losses): Losses => ({ hull: a.hull - b.hull, crew: a.crew - b.crew, riflemen: a.riflemen - b.riflemen })
const isNone = (losses: Losses): boolean => losses.hull === 0 && losses.crew === 0 && losses.riflemen === 0
