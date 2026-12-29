/**
 * Words and small sums for a village's garrison panel: how full the garrison
 * is, what the Upgrade button says (and the note beside it), where each kind
 * of troop is, the escort buttons' labels, and the upkeep.
 * The rules themselves are in src/map/garrison/garrison.ts; this only turns them into words.
 */
import { TROOP_UPKEEP_PER_DAY } from '../../../config/garrison'
import type { TroopKind } from '../../../config/troops'
import type { GameState } from '../../../core/gameState'
import { formatMoney } from '../../../economy/money'
import { garrisonLevel, levelPrice, troopCap, troopsOwned } from '../../../map/garrison/garrison'
import { totalTroops } from '../../../map/garrison/troopCounts'
import type { Village } from '../../../map/villages'
import { troopName } from '../../shared/text/troopWords'

/** The reason the rules give (see canUpgradeGarrison) when the garrison has no level left to buy. */
const TOP_LEVEL_REASON = 'The garrison is at its top level'

/** Like "Troops: 5 of 8": every troop the village has (home, on convoys, in fights) against the garrison's room. */
export const troopCapText = (state: GameState, village: Village): string => {
  return `Troops: ${totalTroops(troopsOwned(state, village.id))} of ${troopCap(village)}`
}

/** "Upgrade to level 2 (10 silver)", or "Top level" when there's no level left to buy. */
export const upgradeButtonText = (village: Village): string => {
  const price = levelPrice(village)
  if (price === null) return 'Top level'
  return `Upgrade to level ${garrisonLevel(village) + 1} (${formatMoney(price)})`
}

/**
 * The note beside a greyed-out Upgrade button: why it can't be pressed (like
 * "Not enough copper"), or null. At the top level the button itself already
 * says "Top level", so that reason isn't repeated beside it.
 */
export const upgradeNote = (reason: string | null): string | null => {
  return reason === TOP_LEVEL_REASON ? null : reason
}

/** How many of a kind of troop are away from home: riding with convoys, or in a fight. */
export const troopsOut = (state: GameState, villageId: string, kind: TroopKind): number => {
  const village = state.map.villages.find((each) => each.id === villageId)
  if (!village) return 0
  return troopsOwned(state, villageId)[kind] - village.troops[kind]
}

/** "2 at home", or "1 at home, 3 out with convoys or in a fight". */
export const troopWhereText = (home: number, out: number): string => {
  return out > 0 ? `${home} at home, ${out} out with convoys or in a fight` : `${home} at home`
}

/** What a screen reader says for an escort's − or + button: "One fewer Guard per convoy" or "One more Guard per convoy". */
export const escortStepLabel = (kind: TroopKind, step: 'fewer' | 'more'): string => {
  return `One ${step} ${troopName(kind, 1)} per convoy`
}

/** What this village's troops cost a day (every one it has, at home or out), in copper. */
export const villageUpkeep = (state: GameState, villageId: string): number => {
  return totalTroops(troopsOwned(state, villageId)) * TROOP_UPKEEP_PER_DAY
}

/** "Upkeep: 5 copper a day here, 12 copper for the whole kingdom", or what each troop will cost while there are none. */
export const upkeepText = (here: number, kingdom: number): string => {
  if (kingdom === 0) return `Upkeep: none yet (each troop costs ${formatMoney(TROOP_UPKEEP_PER_DAY)} a day)`
  return `Upkeep: ${formatMoney(here)} a day here, ${formatMoney(kingdom)} for the whole kingdom`
}
