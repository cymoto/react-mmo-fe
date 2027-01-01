/**
 * What the scouting party screens read from the rules, in one place (like expeditionView.ts).
 *
 * A scouting party (n) is a few heroes sent on an expedition card without you: no events are
 * played, they come home after a while and the rules roll how it went (a letter in the mail says).
 * The rules live in src/quests/expeditions/scouting/, the numbers in src/config/scoutingParties.ts.
 * Every screen imports them from here, so if the rules ever move or rename one, only this file changes.
 */
import type { GameState } from '../../core/gameState'
import { scoutingBusyUntil, scoutingPartiesAway, scoutingTripMs } from '../../quests/expeditions/scouting/scoutingBusy'
import { scoutingChance } from '../../quests/expeditions/scouting/scoutingChance'
import { canSendScoutingParty } from '../../quests/expeditions/scouting/scoutingSend'
import { enoughSupplies, usableSupplyKinds } from '../../quests/expeditions/scouting/scoutingSupplies'
import type { ScoutingParty } from '../../quests/expeditions/scouting/scoutingTypes'
import { busyMarkWords, tripTimeWords } from './scoutingTimes'

export { canSendScoutingParty, enoughSupplies, scoutingChance, scoutingPartiesAway, usableSupplyKinds, type ScoutingParty }

/**
 * The mark shown beside a hero in the Barracks, the Inn and the party pickers, with a live
 * countdown: "Scouting, back in 12:34" while they're away with a scouting party, "Worn out,
 * ready in 8:02" while they rest after one that failed, or null. "Now" is the game's clock
 * (state.lastTickAt), which the tick moves on every second, so the countdown ticks down.
 */
export const scoutingMarkOf = (state: GameState, heroId: string): string | null => {
  return busyMarkWords(scoutingBusyUntil(state, heroId), state.lastTickAt)
}

/** True while the hero is out on a scouting trip (not just worn out at home). */
export const isOutScouting = (state: GameState, heroId: string): boolean => {
  return scoutingBusyUntil(state, heroId)?.kind === 'Scouting'
}

/** How long a scouting party on a trip of this many stops will be away, like "Back in about 30 minutes". */
export const tripTimeOf = (stops: number): string => {
  return tripTimeWords(scoutingTripMs(stops))
}

/** The scouting parties still out (not home yet), soonest home first, for the away list on the Expeditions tab. */
export const partiesOnTheRoad = (state: GameState): ScoutingParty[] => {
  // A party back home but worn out may still be kept by the rules, so only those due back later count.
  const out = scoutingPartiesAway(state).filter((party) => party.returnsAt > state.lastTickAt)
  return [...out].sort((a, b) => a.returnsAt - b.returnsAt)
}
