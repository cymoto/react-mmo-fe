/**
 * A scouting party coming home (n). On each tick (and when the game opens again, so time away
 * counts), every party whose time is up gets back, and one roll with the card's own seeded dice
 * says how it went (it never moves the game's dice):
 *
 *   roll under the chance                      success:    SUCCESS_HAUL_SHARE of the haul, full experience
 *   roll at most CLOSE_CALL_MARGIN over it     close call: CLOSE_CALL_HAUL_SHARE, CLOSE_CALL_EXPERIENCE_SHARE of it
 *   anything else                              failure:    nothing, and the heroes are worn out for a while
 *
 * Nobody dies. The haul goes to the store (copper to your money), and the supplies the trip didn't
 * use come back whatever happened. A letter in the Mail says how it went (see mail/scoutingLetters.ts).
 * The numbers are in src/config/scoutingParties.ts.
 */
import {
  CLOSE_CALL_EXPERIENCE_SHARE,
  CLOSE_CALL_HAUL_SHARE,
  CLOSE_CALL_MARGIN,
  SCOUTING_WORN_OUT_MS,
  SUCCESS_HAUL_SHARE,
} from '../../../config/scoutingParties'
import type { GameState } from '../../../core/gameState'
import { SeededDice } from '../../../core/random'
import { earn } from '../../../economy/wallet'
import { addSupplies, emptySupplies, type SupplyKind } from '../../../map/resources'
import { giveExperience } from '../../comingHome'
import { EXPEDITION_KIND } from '../../kinds/questKinds'
import { withScoutingLetter } from '../../../mail/scoutingLetters'
import { isAway, scoutingPartiesOf } from './scoutingBusy'
import { scoutingLetterNews } from './scoutingReport'
import { spareSupplies } from './scoutingSupplies'
import type { ScoutingHomecoming, ScoutingOutcome, ScoutingParty } from './scoutingTypes'

/** Brings home every party whose time is up by `now`, then lets go of the worn-out parties whose rest is over. */
export const bringScoutsHome = (state: GameState, now: number): GameState => {
  if (scoutingPartiesOf(state).length === 0) return state
  const due = scoutingPartiesOf(state).filter((party) => isAway(party) && party.returnsAt <= now)
  const home = due.reduce(comeHome, state)
  return withoutRestedParties(home, now)
}

/** The party's roll, 0 up to (not including) 1, from the card's own seed: the same every time for the same party. */
export const scoutingRoll = (party: ScoutingParty): number => {
  return new SeededDice(party.seed).next()
}

/** How the party's trip went: under its chance a success, up to CLOSE_CALL_MARGIN over a close call, else a failure. */
export const scoutingOutcome = (party: ScoutingParty): ScoutingOutcome => {
  const roll = scoutingRoll(party)
  if (roll < party.chance) return 'success'
  return roll < party.chance + CLOSE_CALL_MARGIN ? 'closeCall' : 'failure'
}

/** What the party brings home for its outcome: its share of the haul, and of the full experience (experiencePerStop for each stop). */
export const scoutingHomecoming = (party: ScoutingParty): ScoutingHomecoming => {
  const outcome = scoutingOutcome(party)
  const fullExperience = party.stops * EXPEDITION_KIND.experiencePerStop
  const shares = OUTCOME_SHARES[outcome]
  return { outcome, amount: Math.round(party.haul * shares.haul), experience: Math.round(fullExperience * shares.experience) }
}

/** The share of the haul and of the experience each outcome brings. */
const OUTCOME_SHARES: Record<ScoutingOutcome, { haul: number; experience: number }> = {
  success: { haul: SUCCESS_HAUL_SHARE, experience: 1 },
  closeCall: { haul: CLOSE_CALL_HAUL_SHARE, experience: CLOSE_CALL_EXPERIENCE_SHARE },
  failure: { haul: 0, experience: 0 },
}

/** One party gets back: spare supplies, haul and experience in, the letter sent, and the party off the list (or worn out). */
const comeHome = (state: GameState, party: ScoutingParty): GameState => {
  const homecoming = scoutingHomecoming(party)
  const restocked = withSpareSupplies(state, party)
  const withHaul = withTheHaul(restocked, party, homecoming.amount)
  const news = scoutingLetterNews(state, party, homecoming)
  return {
    ...withHaul,
    adventurers: giveExperience(withHaul.adventurers, party.party, homecoming.experience),
    mail: withScoutingLetter(withHaul.mail, news),
    scoutingParties: afterComingHome(scoutingPartiesOf(state), party, homecoming.outcome),
  }
}

/** The list once this party is back: gone, or (after a failure) worn out until SCOUTING_WORN_OUT_MS after it got back. */
const afterComingHome = (parties: readonly ScoutingParty[], party: ScoutingParty, outcome: ScoutingOutcome): ScoutingParty[] => {
  if (outcome !== 'failure') return parties.filter((each) => each.id !== party.id)
  return parties.map((each) => (each.id === party.id ? { ...each, wornOutUntil: party.returnsAt + SCOUTING_WORN_OUT_MS } : each))
}

/** The state without the worn-out parties whose rest is over by `now`. */
const withoutRestedParties = (state: GameState, now: number): GameState => {
  const left = scoutingPartiesOf(state).filter((party) => isAway(party) || now < party.wornOutUntil!)
  return { ...state, scoutingParties: left }
}

/** The store with what the party took but didn't use back in it (what it took, less "enough", for each kind). */
const withSpareSupplies = (state: GameState, party: ScoutingParty): GameState => {
  return { ...state, map: { ...state.map, supplies: addSupplies(state.map.supplies, spareSupplies(party)) } }
}

/** The state with the haul in it: copper to your money, any other resource to the kingdom's store. */
const withTheHaul = (state: GameState, party: ScoutingParty, amount: number): GameState => {
  if (amount <= 0) return state
  if (party.resource === 'copper') return earn(state, amount)
  const haul = { ...emptySupplies(), [party.resource as SupplyKind]: amount }
  return { ...state, map: { ...state.map, supplies: addSupplies(state.map.supplies, haul) } }
}
