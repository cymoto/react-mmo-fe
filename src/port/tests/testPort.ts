/**
 * Helpers for the port tests only: a game with plenty of copper and a port set up
 * the way a test wants, and ready-made ships.
 */
import { createNewGame, type GameState } from '../../core/gameState'
import { LOCAL_PLAYER } from '../../core/actions'
import type { Port, PortShip } from '../port'
import { toMoney } from '../../economy/money'
import { withEveryTownOpen } from '../../map/tests/testMap'

/** Plenty of copper for anything the port sells. */
export const LOTS_OF_COPPER = 100_000_000

/** A new game at time 0 (seed 1) with lots of copper, the port open (see map/townUnlocks.ts) and these changes to its port. */
export const gameWithPort = (changes: Partial<Port> = {}): GameState => {
  const game = withEveryTownOpen(createNewGame(0, 1))
  return { ...game, copper: toMoney(LOTS_OF_COPPER), port: { ...game.port, ...changes } }
}

/** The same game with both port buildings built. */
export const withBothBuildings = (game: GameState): GameState => {
  return { ...game, port: { ...game.port, buildings: { shipyard: true, merchantCorps: true } } }
}

/** A port ship with this id, of this kind, with these men aboard, and this captain (none unless given). */
export const portShip = (id: string, kind: PortShip['kind'] = 'escort', crew = 6, riflemen = 4, captain: string | null = null): PortShip => {
  return { id, kind, crew, riflemen, name: `Test ${id}`, captain }
}

/** Every port action comes from the local player. */
export const player = LOCAL_PLAYER
