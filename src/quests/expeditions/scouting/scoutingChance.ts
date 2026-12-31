/**
 * A scouting party's chance of success (n):
 *
 *   chance = 0.6 x party power / power needed + the supply bonus, never below 5% or above 95%
 *
 * (the numbers are in src/config/scoutingParties.ts; power is in scoutingPower.ts and the supply
 * bonus in scoutingSupplies.ts). The picker shows it live as the player picks heroes and supplies.
 */
import { POWER_SHARE_OF_CHANCE, SCOUTING_CHANCE_MAX, SCOUTING_CHANCE_MIN } from '../../../config/scoutingParties'
import type { GameState } from '../../../core/gameState'
import type { ResourceKind } from '../../../map/resources'
import { offerFor } from '../expeditionBoard'
import { partyPower, powerNeeded } from './scoutingPower'
import { enoughSupplies, supplyBonus } from './scoutingSupplies'
import type { ResourceAmounts } from './scoutingTypes'

/** Who would go, and on which resource's card. */
export interface ScoutingPick {
  resource: ResourceKind
  party: readonly string[]
}

/** The chance (0 to 1) that these heroes, sent with these supplies, bring the card's haul home. 0 with no card for the resource. */
export const scoutingChance = (state: GameState, pick: ScoutingPick, supplies: ResourceAmounts): number => {
  const offer = offerFor(state, pick.resource)
  if (!offer) return 0
  const fromPower = (POWER_SHARE_OF_CHANCE * partyPower(state, pick.party)) / powerNeeded(offer.risk, offer.stops)
  const fromSupplies = supplyBonus(enoughSupplies(state, pick.resource, pick.party), supplies)
  return clampChance(fromPower + fromSupplies)
}

/** The chance kept between SCOUTING_CHANCE_MIN and SCOUTING_CHANCE_MAX. */
const clampChance = (chance: number): number => {
  return Math.min(SCOUTING_CHANCE_MAX, Math.max(SCOUTING_CHANCE_MIN, chance))
}
