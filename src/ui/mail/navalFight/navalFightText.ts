/**
 * Words for naval fights (pirates stopping a trade trip, or raiding the port) on
 * the Mail tab and its battle screen.
 */
import { SHIP_KINDS, type ShipKind } from '../../../config/port'
import { isEmpty } from '../../../map/resources'
import type { FleetShip } from '../../../naval/fleets/fleetBattles'
import type { NavalFightKind, NavalFightResult } from '../../../port/raids/navalFights'

/** The battle screen's heading. */
export const navalFightTitle = (kind: NavalFightKind): string => {
  return kind === 'seaFight' ? 'Pirates at sea' : 'Defend the port'
}

/** How the fight ended, then which ships were lost for good, then (after a raid) any wall cannons knocked out. */
export const navalResultLines = (result: NavalFightResult): string[] => {
  const lines = [outcomeLine(result), result.shipsLost.length > 0 ? `Lost for good: ${result.shipsLost.join(', ')}.` : 'No ships were lost.']
  if (result.wallCannonsLost > 0) lines.push(`Wall cannons knocked out: ${result.wallCannonsLost}.`)
  return lines
}

const outcomeLine = (result: NavalFightResult): string => {
  if (result.result === 'won' && result.kind === 'portRaid') return 'You won! The pirates are driven off.'
  // A sea fight won with none of the port's own ships left (only ships taken from the pirates) loses the cargo anyway.
  if (result.result === 'won') return isEmpty(result.resourcesLost) ? 'You won! The trade trip sails on.' : 'You won, but none of your ships was left to carry the cargo.'
  return result.kind === 'seaFight' ? 'You lost. The pirates took the trip’s cargo.' : 'You lost. The pirates took the port’s stockpile.'
}

/** A pirate fleet as counts of each kind, like "2 Skiffs, 1 Raider", kinds in the order they first come. */
export const pirateFleetText = (fleet: readonly FleetShip[]): string => {
  const counts = new Map<ShipKind, number>()
  for (const ship of fleet) counts.set(ship.kind, (counts.get(ship.kind) ?? 0) + 1)
  if (counts.size === 0) return 'no ships'
  return [...counts].map(([kind, count]) => `${count} ${SHIP_KINDS[kind].name}${count === 1 ? '' : 's'}`).join(', ')
}
