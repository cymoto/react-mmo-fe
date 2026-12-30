/**
 * Naval fights waiting for the player, like the garrison's fights (map/raids/fights.ts):
 *
 * - a sea fight: pirates stopped a trade trip that couldn't beat them off by itself.
 *   The trip is frozen at sea until the player fights it out.
 * - a port raid: pirates attack the port, and its wall cannons and ships in port
 *   couldn't beat them off by themselves. No heroes fight it (n).
 *
 * Each fight sends a letter to the Mail (see mail/navalFightLetters.ts). The
 * player opens its battle from there (see navalFightBattles.ts).
 * A fight is plain data inside the port, so it saves with the game.
 */
import type { FleetShip } from '../../naval/fleets/fleetBattles'
import type { NavalBattle } from '../../naval/navalBattle'
import type { Resources } from '../../map/resources'
import type { PortShip } from '../port'

export type NavalFightKind = 'seaFight' | 'portRaid'

export interface NavalFight {
  /** "n1", "n2"... */
  id: string
  kind: NavalFightKind
  /** For a sea fight, the id of the frozen trade trip. Null for a port raid. */
  trip: string | null
  /** The pirate fleet (rolled when the pirates came). */
  pirates: FleetShip[]
  /** The seed for this fight's own dice, so its battle doesn't change any other rolls. */
  seed: number
  /** When the pirates came (on the port's clock). */
  startedAt: number
  /** The battle once the player has started it, or null while it waits in the Mail. */
  battle: NavalBattle | null
  /** The player's ships that went into the battle (the trip's, or every ship in port). Empty until it starts. */
  ships: PortShip[]
  /** How many wall cannons stood on the wall when the raid's battle started (0 for a sea fight). */
  wallCannons: number
}

/**
 * How a naval fight ended, kept in the port (port.fightResult) after the fight is
 * gone, so the battle screen can show it. The player clears it with dismissNavalFightResult.
 */
export interface NavalFightResult {
  fight: string
  kind: NavalFightKind
  result: 'won' | 'lost'
  /** The names of the player's ships that were sunk or taken (they don't come back, n). */
  shipsLost: string[]
  /** Wall cannons knocked out in a raid (they're gone, guess). */
  wallCannonsLost: number
  /** What the pirates took: a lost trip's cargo, or the port's stockpile after a lost raid (all 0 otherwise). */
  resourcesLost: Resources
  /** The battle as it ended, so the screen can still draw the sea, or null if there was no battle (a raid on a port with no defense left). */
  battle: NavalBattle | null
}

/** What a new fight is about; withNewNavalFight (port/portClock.ts) fills in the rest. */
export type NavalFightStart = Pick<NavalFight, 'kind' | 'trip' | 'pirates'>

/** The fight with this id, or undefined. */
export const findNavalFight = (fights: readonly NavalFight[], id: string): NavalFight | undefined => {
  return fights.find((fight) => fight.id === id)
}

/** The fight whose battle is going on right now, or undefined. Only one naval battle runs at a time. */
export const navalFightInBattle = (fights: readonly NavalFight[]): NavalFight | undefined => {
  return fights.find((fight) => fight.battle !== null)
}

/** True while a raid on the port waits for the player (or its battle is on): no new raid comes, and the stockpile stays put. */
export const raidWaiting = (fights: readonly NavalFight[]): boolean => {
  return fights.some((fight) => fight.kind === 'portRaid')
}

/** The list with this fight swapped for a changed copy (matched by id). */
export const replaceNavalFight = (fights: readonly NavalFight[], changed: NavalFight): NavalFight[] => {
  return fights.map((fight) => (fight.id === changed.id ? changed : fight))
}

/** The list without the fight with this id. */
export const withoutNavalFight = (fights: readonly NavalFight[], id: string): NavalFight[] => {
  return fights.filter((fight) => fight.id !== id)
}
