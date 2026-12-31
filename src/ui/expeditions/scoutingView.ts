/**
 * What the scouting party screens read from the rules, in one place (like expeditionView.ts).
 *
 * A scouting party (n) is a few heroes sent on an expedition card without you: no events are
 * played, they come home after a while and the rules roll how it went (a letter in the mail says).
 * The rules live in src/quests/expeditions/scouting/, the numbers in src/config/scoutingParties.ts.
 * Every screen imports them from here, so if the rules ever move or rename one, only this file changes.
 */
import type { GameState } from '../../core/gameState'
import { isHeroBusyScouting, scoutingPartiesAway } from '../../quests/expeditions/scouting/scoutingBusy'
import { scoutingChance } from '../../quests/expeditions/scouting/scoutingChance'
import { canSendScoutingParty } from '../../quests/expeditions/scouting/scoutingSend'
import { enoughSupplies, usableSupplyKinds } from '../../quests/expeditions/scouting/scoutingSupplies'
import type { ScoutingParty } from '../../quests/expeditions/scouting/scoutingTypes'
import { scoutingMarkWords } from './scoutingSupplies'

export { canSendScoutingParty, enoughSupplies, scoutingChance, scoutingPartiesAway, usableSupplyKinds, type ScoutingParty }

/**
 * The mark shown beside a hero in the Barracks, the Inn and the party pickers: "Scouting" while
 * they're away with a scouting party, "Worn out" while they rest after one that failed, or null.
 * "Now" is the game's clock (state.lastTickAt), which the tick moves on.
 */
export const scoutingMarkOf = (state: GameState, heroId: string): string | null => {
  const away = partiesOnTheRoad(state).some((party) => party.party.includes(heroId))
  return scoutingMarkWords({ away, busy: isHeroBusyScouting(state, heroId, state.lastTickAt) })
}

/** The scouting parties still out (not home yet), soonest home first, for the away list on the Expeditions tab. */
export const partiesOnTheRoad = (state: GameState): ScoutingParty[] => {
  // A party back home but worn out may still be kept by the rules, so only those due back later count.
  const out = scoutingPartiesAway(state).filter((party) => party.returnsAt > state.lastTickAt)
  return [...out].sort((a, b) => a.returnsAt - b.returnsAt)
}
