/**
 * Who's busy with a scouting party (n): a hero away scouting, or back from a failed trip and worn
 * out, can't go on a quest, an expedition or another party (see isValidParty in ../../questStart.ts),
 * can't captain a ship or be let go, and the screens mark them "Scouting" or "Worn out".
 *
 * This file only reads the game state, so the quest, inn and port rules can ask it without
 * pulling in the rest of the scouting rules.
 */
import type { GameState } from '../../../core/gameState'
import type { ScoutingParty } from './scoutingTypes'

/** Every scouting party in the game: the ones out, and the failed ones back and worn out. None in an older save. */
export const scoutingPartiesOf = (state: GameState): ScoutingParty[] => {
  return state.scoutingParties ?? []
}

/** The parties still out on their trip (not back yet), oldest first: the away list on the Expeditions tab. */
export const scoutingPartiesAway = (state: GameState): ScoutingParty[] => {
  return scoutingPartiesOf(state).filter(isAway)
}

/** True while the party hasn't got back yet (a failed party gets wornOutUntil when it's back). */
export const isAway = (party: ScoutingParty): boolean => {
  return party.wornOutUntil === undefined
}

/**
 * True if the hero is away scouting, or worn out after a failed trip until `now` (the last tick,
 * unless it says). A worn-out party leaves the list on the tick when its rest is over.
 */
export const isHeroBusyScouting = (state: GameState, heroId: string, now: number = state.lastTickAt): boolean => {
  return scoutingBusyReason(state, heroId, now) !== null
}

/** Why the hero is busy with a scouting party: "Scouting" while away, "Worn out" while resting after a failure, or null. */
export const scoutingBusyReason = (state: GameState, heroId: string, now: number = state.lastTickAt): 'Scouting' | 'Worn out' | null => {
  const party = scoutingPartiesOf(state).find((each) => each.party.includes(heroId) && (isAway(each) || now < each.wornOutUntil!))
  if (!party) return null
  return isAway(party) ? 'Scouting' : 'Worn out'
}

/** True if the hero is out on a scouting trip right now (not just worn out at home). */
export const isAwayScouting = (state: GameState, heroId: string): boolean => {
  return scoutingPartiesAway(state).some((party) => party.party.includes(heroId))
}
