/**
 * shipsAsShown: where the sea board draws each ship while the last order's events
 * play back. The rules have already moved every ship to where it ends up, but the
 * screen plays the sailing back one leg at a time, so:
 * - the ship gliding right now is left off the board (ShipGlide.tsx draws it moving),
 * - a ship with a leg still to play is drawn where that leg starts, facing the way it faced then
 *   (and showing the side its picture showed then),
 * - every other ship is drawn where the rules put it.
 * A plain function, so it's tested without drawing anything.
 */
import type { NavalEvent, SailEvent } from '../../../naval/events'
import type { NavalBattle } from '../../../naval/navalBattle'
import type { Ship } from '../../../naval/ships'

/** The battle with its ships put where the board should draw them, given the events still to play (the first one showing). */
export const battleAsShown = (battle: NavalBattle, playing: NavalEvent[]): NavalBattle => {
  if (!playing.some(isSail)) return battle
  const gliding = isSail(playing[0]) ? playing[0].shipId : null
  const ships = battle.ships.filter((ship) => ship.id !== gliding).map((ship) => beforeNextSail(ship, playing))
  return { ...battle, ships }
}

/** The ship where its next leg still to play starts (and facing the way it faced then), or as it is if it has none. */
const beforeNextSail = (ship: Ship, playing: NavalEvent[]): Ship => {
  const next = playing.find((event): event is SailEvent => isSail(event) && event.shipId === ship.id)
  if (!next) return ship
  // An older sail with no starting side keeps the ship's own side; a leg with no tiles keeps the ship's own tile.
  return { ...ship, tile: next.path[0] ?? ship.tile, facing: next.startFacing, shownSide: next.startSide ?? ship.shownSide }
}

const isSail = (event: NavalEvent | undefined): event is SailEvent => {
  return event?.kind === 'sail'
}
