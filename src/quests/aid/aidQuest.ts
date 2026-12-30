/**
 * Aid quests (n): "[a kingdom] needs aid". The party takes food and medicine to a kingdom
 * in need, over land (convoy carts), by sea (your transports from the port), or by sea
 * first and then over land. This file has the shapes an aid quest's data takes, and a
 * few small questions about it. The rules live beside it:
 *
 *   aidBoard.ts   rolling the one aid quest on the board, and a new one every few hours
 *   aidStart.ts   whether it can start, and taking the cargo (and the ships) when it does
 *   aidEvents.ts  which story events can come up (none about a boss or villain)
 *   aidStops.ts   setting up each stop: an event, a convoy battle or a sea fight
 *   aidConvoy.ts  how a convoy battle ended: carts lost, cargo lost
 *   aidSea.ts     playing a sea fight, and how it ended: transports lost, cargo lost
 *   aidHome.ts    the end: ships back to port, and what the result says
 *
 * Like every quest, it's plain data (no classes, no functions inside), so it saves with the game.
 */
import type { AidRoute, AidStopKind } from '../../config/aidQuests'
import type { NavalBattle } from '../../naval/navalBattle'
import type { PortShip } from '../../port/port'

/** How much food and medicine an aid quest carries, like { food: 120, medicine: 80 }. */
export interface AidCargo {
  food: number
  medicine: number
}

/** What an aid quest on the board says about itself (QuestOffer.aid). */
export interface AidDetails {
  /** The kingdom in need, like "Valdor". */
  kingdom: string
  /** How the cargo travels: over land, by sea, or both. */
  route: AidRoute
  /** The food and medicine it needs (taken from the kingdom when it starts). */
  cargo: AidCargo
  /** How strong the raiders at each convoy battle are (see battle/garrison/fightLineup.ts). */
  convoyStrength: number
  /** How many points of pirate ships come at each sea fight (see naval/fleets/pirateFleets.ts). */
  pirateRating: number
}

/** An aid quest under way (ActiveQuest.aid): what it set out with, and how it's going. */
export interface AidRun extends AidDetails {
  /** The stops, in order (see AID_STOP_PLANS in config/aidQuests.ts). */
  plan: AidStopKind[]
  /** What's still being carried (it starts as the cargo, and battles can lose some of it). */
  carried: AidCargo
  /** The port's ships sailing with the cargo (none on a ground quest). They go home when the quest ends. */
  ships: PortShip[]
  /** The sea fight at a sea stop (kept after it ends, so the screen can show it), or null. */
  seaBattle: NavalBattle | null
  /** True once a battle was lost or all the cargo is gone: the quest has failed. */
  lost: boolean
}

/** No food and no medicine. */
export const noCargo = (): AidCargo => {
  return { food: 0, medicine: 0 }
}

/** Food and medicine together. */
export const cargoTotal = (cargo: AidCargo): number => {
  return cargo.food + cargo.medicine
}

/** The cargo times a share (0 to 1) of it kept, rounded down to whole food and medicine. */
export const cargoShare = (cargo: AidCargo, kept: number): AidCargo => {
  // A tiny amount is added before rounding down, so 3 thirds of 90 come out as 90, not 89.99999.
  const slack = 1e-9
  return { food: Math.floor(cargo.food * kept + slack), medicine: Math.floor(cargo.medicine * kept + slack) }
}

/** True when an aid quest has failed: a battle was lost, or there's nothing left to deliver. */
export const aidFailed = (aid: AidRun | undefined): boolean => {
  return aid !== undefined && (aid.lost || cargoTotal(aid.carried) === 0)
}
