/**
 * Scouting parties (n, 2026-12-31): instead of going on an expedition yourself, send 1 to 8 heroes
 * (never your own character) from its card. Nobody plays it: they're away for 10 minutes a stop, and
 * when they get back one seeded roll against their chance says how it went. This file has the shapes;
 * the numbers are in src/config/scoutingParties.ts, and the rules live beside this file:
 *
 *   scoutingPower.ts     a hero's power (level and gear points), the party's, and the power a card needs
 *   scoutingSupplies.ts  which supplies the party can use, how much is "enough", and their bonus
 *   scoutingChance.ts    the chance of success: power over power needed, plus the supply bonus
 *   scoutingBusy.ts      the parties out, whether a hero is away scouting or worn out (and until when), and a trip's time
 *   scoutingSend.ts      who can be sent, and sending them (the sendScoutingParty action)
 *   scoutingReturn.ts    the tick that brings them home: the roll, the haul, experience
 *   scoutingReport.ts    the words of the letter they send when they get back
 *
 * Like everything in the game state, a party is plain data, so it saves with the game.
 */
import type { ResourceKind } from '../../../map/resources'
import type { ExpeditionRisk } from '../expeditionTypes'

/** How a scouting party's trip went: a success, a close call (missed by a little), or a failure. */
export type ScoutingOutcome = 'success' | 'closeCall' | 'failure'

/** Some amount of some resources, like { arrows: 15, food: 6 }. A kind left out is none. */
export type ResourceAmounts = Partial<Record<ResourceKind, number>>

/** One scouting party: out on its trip, or back after a failure and worn out (state.scoutingParties). */
export interface ScoutingParty {
  /** A short unique id like "scout8" (from the board's count of rolled cards). */
  id: string
  /** The card it took: its resource, risk, stops and haul (before the outcome's share). */
  resource: ResourceKind
  risk: ExpeditionRisk
  stops: number
  haul: number
  /** The heroes who went, by id. */
  party: string[]
  /** The supplies it took from the store (only kinds it can use). */
  supplies: ResourceAmounts
  /** The most of each kind the trip uses up ("enough"); the rest of what it took comes back. */
  enough: ResourceAmounts
  /** Its chance of success when it set off, 0 to 1. */
  chance: number
  /** The card's own dice seed, for the roll when it gets back. */
  seed: number
  /** When it set off and when it gets back (milliseconds since 1970). */
  startedAt: number
  returnsAt: number
  /** Set once a failed party is back: its heroes are worn out until then. Missing while it's away. */
  wornOutUntil?: number
}

/** What a party brings home when it gets back: its outcome, how much of the resource, and each hero's experience. */
export interface ScoutingHomecoming {
  outcome: ScoutingOutcome
  amount: number
  experience: number
}
