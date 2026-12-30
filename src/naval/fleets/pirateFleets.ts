/**
 * The pirates a challenge rating brings: a fleet of pirate ships for a fight at
 * sea or a raid on the port (see port/portClock.ts and port/raids/portRaids.ts).
 *
 * Pure like every rule here: the same dice always give the same fleet.
 */
import { PIRATE_FLEET_MAX_SHIPS, PIRATE_SHIP_KINDS, SHIP_KINDS, type ShipKind, type ShipKindInfo } from '../../config/port'
import type { SeededDice } from '../../core/random'
import type { FleetShip } from './fleetBattles'
import { PIRATE_SHIP_NAMES, shipName } from '../shipNames'

/** A kind's numbers, typed so the optional ones (fleetPoints, pirateCrew...) can be read on any kind. */
const infoOf = (kind: ShipKind): ShipKindInfo => {
  return SHIP_KINDS[kind]
}

/** How much of a challenge rating one pirate ship of this kind uses up. */
const fleetPointsOf = (kind: ShipKind): number => {
  return infoOf(kind).fleetPoints ?? 1
}

/**
 * The pirates a challenge rating brings: the rating is spent as points on pirate
 * ships, each picked at random among the kinds that still fit in what's left, until
 * nothing fits or the fleet has PIRATE_FLEET_MAX_SHIPS ships. Rating 0 brings no one.
 */
export const pirateFleetFor = (challengeRating: number, dice: SeededDice): FleetShip[] => {
  const fleet: FleetShip[] = []
  let pointsLeft = Math.max(0, Math.floor(challengeRating))
  while (fleet.length < PIRATE_FLEET_MAX_SHIPS) {
    const fits = PIRATE_SHIP_KINDS.filter((kind) => fleetPointsOf(kind) <= pointsLeft)
    if (fits.length === 0) break
    const kind = dice.pickFrom(fits)
    pointsLeft -= fleetPointsOf(kind)
    fleet.push(pirateShip(kind, fleet.length))
  }
  return fleet
}

/** The fleet's nth pirate ship (counting from 0), with its kind's pirate crew and riflemen. */
const pirateShip = (kind: ShipKind, index: number): FleetShip => {
  const info = infoOf(kind)
  return { id: `pirate-${index + 1}`, kind, crew: info.pirateCrew ?? info.maxCrew, riflemen: info.pirateRiflemen ?? info.maxRiflemen, name: shipName(PIRATE_SHIP_NAMES, index) }
}

