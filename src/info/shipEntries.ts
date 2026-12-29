/**
 * Encyclopedia entries for the port's ships (the three the Shipyard builds and the
 * pirates' three) and the wall cannon on the port's beach wall. Every number comes
 * from src/config/port.ts, so the Info tab always matches the game.
 */
import { SHIP_KIND_IDS, SHIP_KINDS, WALL_CANNON_HP, WALL_CANNON_PRICE, WALL_CANNON_RANGE, type ShipKind, type ShipKindInfo } from '../config/port'
import { priceFact, type InfoEntry } from './infoEntry'

/** The wall cannon's entry id (the screen finds its picture by it). */
export const WALL_CANNON_ENTRY_ID = 'ship-wall-cannon'

/** A ship kind's entry id, like "ship-escort". */
export const shipEntryId = (kind: ShipKind): string => {
  return `ship-${kind}`
}

/** The ship kind an entry id names, or undefined (the wall cannon or any other entry). */
export const shipKindOfEntry = (id: string): ShipKind | undefined => {
  return SHIP_KIND_IDS.find((kind) => shipEntryId(kind) === id)
}

/** Every ship kind, then the wall cannon. */
export const shipEntries = (): InfoEntry[] => {
  return [...SHIP_KIND_IDS.map(shipEntry), wallCannonEntry()]
}

/** One ship kind: who sails it, its guns, hull and moves, who's aboard, and (the player's) price. */
export const shipEntry = (kind: ShipKind): InfoEntry => {
  const info: ShipKindInfo = SHIP_KINDS[kind]
  const facts = info.owner === 'player' ? playerShipFacts(info) : pirateShipFacts(info)
  return { id: shipEntryId(kind), name: info.name, facts }
}

/** A kind's fighting numbers in one line, like "4 cannons · Hull 22 · Move 4" (the Port panel shows it too). */
export const shipNumbersText = (kind: ShipKind): string => {
  return fightingNumbers(SHIP_KINDS[kind])
}

/** "4 cannons · Hull 22 · Move 4" ("No cannons" for a Transport). */
const fightingNumbers = (info: ShipKindInfo): string => {
  const guns = info.cannons === 0 ? 'No cannons' : `${info.cannons} cannons`
  return `${guns} · Hull ${info.hull} · Move ${info.move}`
}

const playerShipFacts = (info: ShipKindInfo): string[] => {
  return [
    'Built at the Shipyard',
    fightingNumbers(info),
    `Room for ${info.maxCrew} sailors and ${info.maxRiflemen} riflemen`,
    `${priceFact(info.price ?? 0)}, built in ${info.buildHours ?? 0} hours`,
  ]
}

const pirateShipFacts = (info: ShipKindInfo): string[] => {
  return ['Sailed by pirates', fightingNumbers(info), `Sails with ${info.pirateCrew ?? info.maxCrew} sailors and ${info.pirateRiflemen ?? info.maxRiflemen} riflemen`]
}

/** The wall cannon: one gun on the beach wall that fires straight out along its row and needs no crew. */
export const wallCannonEntry = (): InfoEntry => {
  return {
    id: WALL_CANNON_ENTRY_ID,
    name: 'Wall cannon',
    facts: [
      'Built at the port, one a row of the beach wall',
      `1 cannon · Hull ${WALL_CANNON_HP} · Fires ${WALL_CANNON_RANGE} tiles out along its row`,
      'Needs no crew, never moves, and helps defend the port from pirate raids',
      priceFact(WALL_CANNON_PRICE),
    ],
  }
}
