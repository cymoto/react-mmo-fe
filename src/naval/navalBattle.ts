/**
 * A naval battle: the sea, every ship on it, whose turn it is, the log and
 * the dice's seed. Like the land battles, the rules never change a battle in
 * place: each one hands back a new battle (that's what the `...` copies do).
 */
import type { Tile } from '../battle/grid'
import { sameTile } from '../battle/grid'
import type { Boarding } from './boarding/boarding'
import type { NavalEvent } from './events'
import type { Sea } from './sea'
import type { NavalSide, Ship } from './ships'

export interface NavalBattle {
  sea: Sea
  ships: Ship[]
  /** Counts the player's turns, from 1. */
  turn: number
  /** 'won' once no enemy ship is left, 'lost' once no player ship is left, null while it goes on. */
  result: 'won' | 'lost' | null
  /** What happened, one line each, oldest first. */
  log: string[]
  /** What the last command did, for the screen to play back (see events.ts). */
  events: NavalEvent[]
  /** The dice's seed, moved on by each roll (see core/random.ts). */
  seed: number
  /**
   * The boarding fight going on right now, on a ship's deck (see boarding/boarding.ts), or null.
   * While it's on, nothing else happens at sea. Missing (a battle saved before boarding fights) counts as none.
   */
  boarding?: Boarding | null
}

/** The ship with this id, or undefined if there's none. */
export const findShip = (battle: NavalBattle, id: string): Ship | undefined => {
  return battle.ships.find((ship) => ship.id === id)
}

/** The ship on a tile, if any. */
export const shipAt = (battle: NavalBattle, tile: Tile): Ship | undefined => {
  return battle.ships.find((ship) => sameTile(ship.tile, tile))
}

/** Every ship of one side. */
export const shipsOf = (battle: NavalBattle, side: NavalSide): Ship[] => {
  return battle.ships.filter((ship) => ship.side === side)
}

/** The other side. */
export const opponentOf = (side: NavalSide): NavalSide => {
  return side === 'player' ? 'enemy' : 'player'
}

/** The battle with this ship put back in its place (matched by id). */
export const withShip = (battle: NavalBattle, ship: Ship): NavalBattle => {
  return { ...battle, ships: battle.ships.map((other) => (other.id === ship.id ? ship : other)) }
}

/** The battle without this ship (it sank). */
export const withoutShip = (battle: NavalBattle, id: string): NavalBattle => {
  return { ...battle, ships: battle.ships.filter((ship) => ship.id !== id) }
}

/** The battle with lines added to its log. */
export const withLog = (battle: NavalBattle, ...lines: string[]): NavalBattle => {
  return { ...battle, log: [...battle.log, ...lines] }
}

/** The battle with an event added for the screen. */
export const withEvent = (battle: NavalBattle, event: NavalEvent): NavalBattle => {
  return { ...battle, events: [...battle.events, event] }
}

/** Sets the result once a side has no ships left. */
export const withResultChecked = (battle: NavalBattle): NavalBattle => {
  if (battle.result) return battle
  if (shipsOf(battle, 'enemy').length === 0) return withLog({ ...battle, result: 'won' }, 'Every enemy ship is gone. You win!')
  if (shipsOf(battle, 'player').length === 0) return withLog({ ...battle, result: 'lost' }, 'Your fleet is gone. You lose.')
  return battle
}

/** True if the ship can still give orders this turn: on its side's turn, battle going on, not done. */
export const canStillAct = (battle: NavalBattle, ship: Ship): boolean => {
  return battle.result === null && !ship.done
}
