/**
 * Who's busy with a scouting party (n): a hero away scouting, or back from a failed trip and worn
 * out, can't go on a quest, an expedition or another party (see isValidParty in ../../questStart.ts),
 * can't captain a ship or be let go, and the screens mark them "Scouting" or "Worn out" with a
 * countdown to when they're free (scoutingBusyUntil).
 *
 * This file only reads the game state, so the quest, inn and port rules can ask it without
 * pulling in the rest of the scouting rules.
 */
import { SCOUTING_MS_PER_STOP } from '../../../config/scoutingParties'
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

/** Why a hero is busy with a scouting party: "Scouting" while away, "Worn out" while resting after a failure. */
export type ScoutingBusyKind = 'Scouting' | 'Worn out'

/** Why the hero is busy with a scouting party: "Scouting" while away, "Worn out" while resting after a failure, or null. */
export const scoutingBusyReason = (state: GameState, heroId: string, now: number = state.lastTickAt): ScoutingBusyKind | null => {
  return scoutingBusyUntil(state, heroId, now)?.kind ?? null
}

/**
 * Why the hero is busy with a scouting party and until when (milliseconds since 1970), or null if
 * they aren't: "Scouting" until the party gets back, or "Worn out" until their rest after a failed
 * trip is over. The screens count down to `until` ("Scouting, back in 12:34").
 */
export const scoutingBusyUntil = (state: GameState, heroId: string, now: number = state.lastTickAt): { kind: ScoutingBusyKind; until: number } | null => {
  const party = busyPartyOf(state, heroId, now)
  if (!party) return null
  return isAway(party) ? { kind: 'Scouting', until: party.returnsAt } : { kind: 'Worn out', until: party.wornOutUntil! }
}

/** The party that keeps the hero busy at `now`: one still out, or a failed one whose rest isn't over. */
const busyPartyOf = (state: GameState, heroId: string, now: number): ScoutingParty | undefined => {
  return scoutingPartiesOf(state).find((each) => each.party.includes(heroId) && (isAway(each) || now < each.wornOutUntil!))
}

/** How long a scouting party is away on a trip of this many stops (SCOUTING_MS_PER_STOP for each), in milliseconds. */
export const scoutingTripMs = (stops: number): number => {
  return stops * SCOUTING_MS_PER_STOP
}

/** True if the hero is out on a scouting trip right now (not just worn out at home). */
export const isAwayScouting = (state: GameState, heroId: string): boolean => {
  return scoutingPartiesAway(state).some((party) => party.party.includes(heroId))
}
