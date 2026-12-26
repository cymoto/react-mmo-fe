/**
 * The naval playground's setup: how many ships each side has, and how many
 * riflemen and crew each ship carries (and, if given, its kind; otherwise the
 * side's default kind, DEFAULT_SHIP_KIND in config/naval.ts). Then createNavalBattle makes the battle:
 * a sea with a few rocks, the player's ships down the left edge facing right,
 * the enemy's down the right edge facing left.
 *
 * The playground has no heroes, so each of the player's ships gets a stand-in captain
 * (see playgroundCaptainUnit in src/battle/boarding/deckCrew.ts), who fights on deck when
 * it boards or is boarded. The enemy's ships have the Pirate Captain, like every pirate ship.
 */
import { playgroundCaptainUnit } from '../battle/boarding/deckCrew'
import { DEFAULT_CREW, DEFAULT_RIFLEMEN, MAX_CREW, MAX_RIFLEMEN, MAX_SHIPS_PER_SIDE } from '../config/naval'
import type { ShipKind } from '../config/port'
import { SeededDice } from '../core/random'
import type { NavalBattle } from './navalBattle'
import { makeSea } from './sea'
import { makeShip, type NavalSide, type Ship } from './ships'
import { ENEMY_SHIP_NAMES, PLAYER_SHIP_NAMES, shipName } from './shipNames'

/** One ship's men, as picked in the form. */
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

const DEFAULT_PLAN: ShipPlan = { riflemen: DEFAULT_RIFLEMEN, crew: DEFAULT_CREW }

export const defaultNavalSetup: NavalSetup = { player: [DEFAULT_PLAN, DEFAULT_PLAN], enemy: [DEFAULT_PLAN, DEFAULT_PLAN] }

/** A whole number kept from min to max. */
function clampWhole(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value) || 0))
}

/** The setup with that side's fleet grown or shrunk to `count` ships (1 to MAX_SHIPS_PER_SIDE). Ships already set keep their men. */
export function withShipCount(setup: NavalSetup, side: NavalSide, count: number): NavalSetup {
  const wanted = clampWhole(count, 1, MAX_SHIPS_PER_SIDE)
  const fleet = setup[side].slice(0, wanted)
  while (fleet.length < wanted) fleet.push(DEFAULT_PLAN)
  return { ...setup, [side]: fleet }
}

/** The setup with one ship's riflemen and crew changed, kept inside the limits. */
export function withShipPlan(setup: NavalSetup, side: NavalSide, index: number, plan: ShipPlan): NavalSetup {
  const kept = { ...plan, riflemen: clampWhole(plan.riflemen, 0, MAX_RIFLEMEN), crew: clampWhole(plan.crew, 0, MAX_CREW) }
  return { ...setup, [side]: setup[side].map((old, at) => (at === index ? kept : old)) }
}

/** A new battle from the setup. The same seed always gives the same sea. */
export function createNavalBattle(setup: NavalSetup, seed: number): NavalBattle {
  const dice = new SeededDice(seed)
  const sea = makeSea(dice)
  const ships = [...placeFleet(setup.player, 'player', 1, sea.rows), ...placeFleet(setup.enemy, 'enemy', sea.cols - 2, sea.rows)]
  return { sea, ships, turn: 1, result: null, log: ['Turn 1: your fleet’s orders.'], events: [], seed: dice.seed }
}

/** One side's ships in a column, spread evenly down the sea, facing the other side. */
function placeFleet(plans: ShipPlan[], side: NavalSide, column: number, rows: number): Ship[] {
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
