/**
 * Version 34 to 35: the port town arrived (state.port, see port/port.ts).
 * A version 34 save gets an empty port: nothing built, no ships, an empty stockpile.
 *
 * The port is written out here in full (not made with newPort) on purpose: an upgrade
 * must keep doing exactly the same thing forever, even if newPort changes later.
 * Its clock starts at the map's clock (or the income clock), and its seed is mixed
 * from the game's seed like a new game's port. Its first raid is due at once: there's
 * nothing to take yet, so that raid passes it by and the next one is rolled.
 */
import { isRecord, type SaveData } from '../saveData'

/** The same mix a new game uses for the port's dice (PORT_SEED_MIX in core/gameState.ts), written out so this upgrade never changes. */
const PORT_SEED_MIX_AT_35 = 0x9047

/** A version 34 save with an empty port added (a port already there is kept as it is). */
export const upgradeToVersion35 = (data: SaveData): SaveData => {
  const port = isRecord(data.port) ? data.port : emptyPortAt(clockOf(data), seedOf(data))
  return { ...data, port, version: 35 }
}

/** When the port's clock starts: the map's clock, or else the income clock, or else 0. */
const clockOf = (data: SaveData): number => {
  const map = data.map
  if (isRecord(map) && typeof map.clock === 'number') return map.clock
  return typeof data.lastTickAt === 'number' ? data.lastTickAt : 0
}

/** The port's own seed, mixed from the game's seed. */
const seedOf = (data: SaveData): number => {
  const seed = typeof data.seed === 'number' ? data.seed : 0
  return (seed ^ PORT_SEED_MIX_AT_35) >>> 0
}

/** An empty port as version 35 has it. */
const emptyPortAt = (clock: number, seed: number): SaveData => {
  return {
    buildings: { shipyard: false, merchantCorps: false },
    wallCannons: 0,
    ships: [],
    shipOrders: [],
    sailors: 0,
    riflemen: 0,
    stockpile: { copper: 0, gunpowder: 0, arrows: 0, reverence: 0, crystals: 0 },
    trips: [],
    nextRaidAt: clock,
    fights: [],
    fightResult: null,
    clock,
    seed,
    nextShipNumber: 1,
    nextTripNumber: 1,
    nextFightNumber: 1,
    log: [],
  }
}
