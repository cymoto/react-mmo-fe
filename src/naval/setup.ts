/**
 * The naval playground's setup: how many ships each side has, what kind each ship is,
 * and how many riflemen and crew it carries. Your fleet picks from your port's ships
 * (Transport, Escort, Ship of the Line), the enemy fleet from the pirate ships (Skiff,
 * Skirmisher, Raider); a ship with no kind is its side's default kind (DEFAULT_SHIP_KIND
 * in config/naval.ts). A ship never carries more riflemen or crew than its kind holds
 * (maxRiflemen / maxCrew in config/port.ts SHIP_KINDS). Then createNavalBattle makes the battle:
 * a sea with a few rocks, the player's ships down the left edge facing right,
 * the enemy's down the right edge facing left.
 *
 * The playground has no heroes, so each of the player's ships gets a default captain
 * (see playgroundCaptainUnit in src/battle/boarding/deckCrew.ts), who fights on deck when
 * it boards or is boarded. The enemy's ships have the Pirate Captain, like every pirate ship.
 */
import { playgroundCaptainUnit } from '../battle/boarding/deckCrew'
import { DEFAULT_SHIP_KIND, MAX_SHIPS_PER_SIDE } from '../config/naval'
import { PIRATE_SHIP_KINDS, PLAYER_SHIP_KINDS, SHIP_KINDS, type ShipKind } from '../config/port'
import { SeededDice } from '../core/random'
import type { NavalBattle } from './navalBattle'
import { makeSea } from './sea'
import { makeShip, type NavalSide, type Ship } from './ships'
import { ENEMY_SHIP_NAMES, PLAYER_SHIP_NAMES, shipName } from './shipNames'

/** One ship's kind and men, as picked in the form. */
export interface ShipPlan {
  riflemen: number
  crew: number
  /** Missing: the side's default kind. */
  kind?: ShipKind
}

export interface NavalSetup {
  player: ShipPlan[]
  enemy: ShipPlan[]
}

/** The most riflemen and crew a ship can carry. */
export interface ShipLimits {
  riflemen: number
  crew: number
}

/** The kinds a side picks from: your port's ships for your fleet, the pirate ships for the enemy's. */
export const shipKindsFor = (side: NavalSide): ShipKind[] => {
  return side === 'player' ? PLAYER_SHIP_KINDS : PIRATE_SHIP_KINDS
}

/** The plan's kind, or the side's default kind if it has none (or one that side doesn't sail). */
export const planKind = (plan: ShipPlan, side: NavalSide): ShipKind => {
  return plan.kind && shipKindsFor(side).includes(plan.kind) ? plan.kind : DEFAULT_SHIP_KIND[side]
}

/** How many riflemen and crew the plan's kind of ship holds (the form's steppers stop there). */
export const planLimits = (plan: ShipPlan, side: NavalSide): ShipLimits => {
  const info = SHIP_KINDS[planKind(plan, side)]
  return { riflemen: info.maxRiflemen, crew: info.maxCrew }
}

/** A whole number kept from min to max. */
const clampWhole = (value: number, min: number, max: number): number => {
  return Math.min(max, Math.max(min, Math.round(value) || 0))
}

/** The plan with a kind that side sails, and its men cut down to what that kind holds. */
const keptInLimits = (plan: ShipPlan, side: NavalSide): ShipPlan => {
  const kind = planKind(plan, side)
  const limits = planLimits({ ...plan, kind }, side)
  return { kind, riflemen: clampWhole(plan.riflemen, 0, limits.riflemen), crew: clampWhole(plan.crew, 0, limits.crew) }
}

/** A ship of that kind (or the side's default kind) with as many riflemen and crew as it holds (n: playground ships start full). */
const fullPlan = (side: NavalSide, kind?: ShipKind): ShipPlan => {
  const plan = { kind: planKind({ riflemen: 0, crew: 0, kind }, side), riflemen: 0, crew: 0 }
  return { ...plan, ...planLimits(plan, side) }
}

/** A new ship for that side: its default kind, full of riflemen and crew. */
const defaultPlan = (side: NavalSide): ShipPlan => fullPlan(side)

export const defaultNavalSetup: NavalSetup = {
  player: [defaultPlan('player'), defaultPlan('player')],
  enemy: [defaultPlan('enemy'), defaultPlan('enemy')],
}

/** The setup with that side's fleet grown or shrunk to `count` ships (1 to MAX_SHIPS_PER_SIDE). Ships already set keep their men. */
export const withShipCount = (setup: NavalSetup, side: NavalSide, count: number): NavalSetup => {
  const wanted = clampWhole(count, 1, MAX_SHIPS_PER_SIDE)
  const fleet = setup[side].slice(0, wanted)
  while (fleet.length < wanted) fleet.push(defaultPlan(side))
  return { ...setup, [side]: fleet }
}

/**
 * The setup with one ship's kind, riflemen or crew changed. A ship given a new kind starts full
 * again, with as many riflemen and crew as that kind holds. Otherwise the men are kept inside
 * what its kind holds.
 */
export const withShipPlan = (setup: NavalSetup, side: NavalSide, index: number, plan: ShipPlan): NavalSetup => {
  const old = setup[side][index]
  const newKind = old !== undefined && planKind(plan, side) !== planKind(old, side)
  const kept = newKind ? fullPlan(side, plan.kind) : keptInLimits(plan, side)
  return { ...setup, [side]: setup[side].map((old, at) => (at === index ? kept : old)) }
}

/** A new battle from the setup. The same seed always gives the same sea. */
export const createNavalBattle = (setup: NavalSetup, seed: number): NavalBattle => {
  const dice = new SeededDice(seed)
  const sea = makeSea(dice)
  const ships = [...placeFleet(setup.player, 'player', 1, sea.rows), ...placeFleet(setup.enemy, 'enemy', sea.cols - 2, sea.rows)]
  return { sea, ships, turn: 1, result: null, log: ['Turn 1: your fleet’s orders.'], events: [], seed: dice.seed }
}

/** One side's ships in a column, spread evenly down the sea, facing the other side. */
const placeFleet = (plans: ShipPlan[], side: NavalSide, column: number, rows: number): Ship[] => {
  const names = side === 'player' ? PLAYER_SHIP_NAMES : ENEMY_SHIP_NAMES
  return plans.map((plan, index) => {
    const id = `${side === 'player' ? 'p' : 'e'}${index + 1}`
    return makeShip({
      id,
      name: shipName(names, index),
      side,
      tile: { x: column, y: Math.floor(((index + 0.5) * rows) / plans.length) },
      facing: side === 'player' ? 'right' : 'left',
      ...plan,
      // Only the player's ships carry a captain; the enemy always has the Pirate Captain.
      captain: side === 'player' ? playgroundCaptainUnit(`captain-${id}`) : undefined,
    })
  })
}
