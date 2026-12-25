/**
 * Boarding: sailing alongside and storming the other ship.
 *
 * A ship within BOARDING_RANGE (side by side) can send its riflemen over. The
 * chance it works comes from the difference in riflemen (n): even numbers give
 * BOARDING_BASE_CHANCE, and each rifleman more (or fewer) adds (or takes off)
 * BOARDING_CHANCE_PER_RIFLEMAN, kept between the min and max chance.
 *
 * - It works: the ship is taken and switches sides (n). Its own riflemen are
 *   beaten, and it comes out of the fight battered (n): at most
 *   CAPTURED_MAX_RIFLEMEN of the boarders stay aboard (only if it had a
 *   rifleman before), it keeps at most CAPTURED_MAX_CREW sailors, and
 *   CAPTURED_HULL_SHARE of its hull (rounded up, at least 1). It can't act this turn.
 * - It fails: the boarders lose BOARDING_FAIL_LOSS of their riflemen (rounded up).
 *
 * Boarding uses the riflemen, so it needs riflemen who haven't fired this
 * turn, and it ends the boarding ship's turn either way, even with moves left:
 * its riflemen are over the side and the two ships are lashed together.
 * A wall cannon is on the beach, not a ship, so it can't be boarded.
 */
import { countOf, riflemenCount } from './words'
import { distance } from '../battle/grid'
import {
  BOARDING_BASE_CHANCE,
  BOARDING_CHANCE_PER_RIFLEMAN,
  BOARDING_FAIL_LOSS,
  BOARDING_MAX_CHANCE,
  BOARDING_MIN_CHANCE,
  BOARDING_RANGE,
  CAPTURED_HULL_SHARE,
  CAPTURED_MAX_CREW,
  CAPTURED_MAX_RIFLEMEN,
} from '../config/naval'
import type { SeededDice } from '../core/random'
import { findShip, opponentOf, shipsOf, withEvent, withLog, withResultChecked, withShip, type NavalBattle } from './navalBattle'
import { canFireRifles } from './rifles'
import { isWallCannon, kindOf } from './shipKinds'
import type { Ship } from './ships'

/** The chance a boarding party of `boarders` riflemen takes a ship defended by `defenders` riflemen. */
export function boardingChance(boarders: number, defenders: number): number {
  const chance = BOARDING_BASE_CHANCE + BOARDING_CHANCE_PER_RIFLEMAN * (boarders - defenders)
  return Math.min(BOARDING_MAX_CHANCE, Math.max(BOARDING_MIN_CHANCE, chance))
}

/** The other side's ships close enough to board (and the ship's riflemen are free to go). Never a wall cannon. */
export function boardingTargets(battle: NavalBattle, ship: Ship): Ship[] {
  if (!canFireRifles(battle, ship)) return []
  return shipsOf(battle, opponentOf(ship.side)).filter((target) => !isWallCannon(target) && distance(ship.tile, target.tile) <= BOARDING_RANGE)
}

/** Boards the target. Hands back the same battle if it can't. */
export function boardShip(battle: NavalBattle, shipId: string, targetId: string, dice: SeededDice): NavalBattle {
  const ship = findShip(battle, shipId)
  const target = findShip(battle, targetId)
  if (!ship || !target || !boardingTargets(battle, ship).includes(target)) return battle
  const chance = boardingChance(ship.riflemen, target.riflemen)
  const success = dice.next() < chance
  const next = success ? captured(battle, ship, target) : repelled(battle, ship, target)
  const withShot = withEvent(next, { kind: 'boarding', shipId, targetId, from: ship.tile, to: target.tile, chance, success })
  return withResultChecked(withShot)
}

/** The boarders win: the target changes sides, battered, with a few of the boarders as its new riflemen. */
function captured(battle: NavalBattle, ship: Ship, target: Ship): NavalBattle {
  const prizeCrew = riflemenLeftAboard(ship, target)
  const crew = crewLeftAboard(target)
  const hull = hullLeftAfterBoarding(target)
  let next = withShip(battle, { ...ship, riflemen: ship.riflemen - prizeCrew, riflesFired: true, done: true })
  // It keeps its kind (written down, so an old ship without one doesn't take its new side's default).
  next = withShip(next, { ...target, kind: kindOf(target), side: ship.side, riflemen: prizeCrew, crew, hull, done: true })
  const aboard = `${riflemenCount(prizeCrew)} and ${countOf(crew, 'sailor', 'sailors')} are left aboard, hull down to ${hull}.`
  return withLog(next, `${ship.name} boards ${target.name} and takes it! ${aboard}`)
}

/**
 * How many boarders stay on the captured ship as its riflemen: at most
 * CAPTURED_MAX_RIFLEMEN, none if it had no rifleman before (n), and never more
 * than the boarders have.
 */
export function riflemenLeftAboard(boarders: Ship, target: Ship): number {
  return Math.min(CAPTURED_MAX_RIFLEMEN, target.riflemen, boarders.riflemen)
}

/** How many sailors the captured ship keeps: at most CAPTURED_MAX_CREW, and never more than it had (n). */
export function crewLeftAboard(target: Ship): number {
  return Math.min(CAPTURED_MAX_CREW, target.crew)
}

/** The captured ship's hull: CAPTURED_HULL_SHARE of what it had, rounded up, and at least 1 so taking it doesn't sink it. */
export function hullLeftAfterBoarding(target: Ship): number {
  return Math.max(1, Math.ceil(target.hull * CAPTURED_HULL_SHARE))
}

/** The defenders hold: the boarders lose some riflemen. */
function repelled(battle: NavalBattle, ship: Ship, target: Ship): NavalBattle {
  const lost = Math.ceil(ship.riflemen * BOARDING_FAIL_LOSS)
  const next = withShip(battle, { ...ship, riflemen: ship.riflemen - lost, riflesFired: true, done: true })
  return withLog(next, `${ship.name} tries to board ${target.name} but is driven back, losing ${riflemenCount(lost)}.`)
}
