/**
 * The player's commands in a village's garrison: hiring a troop, upgrading
 * the garrison, and setting how many troops ride with each convoy.
 *
 * Each checks it's allowed (with the questions in garrison.ts) and gives
 * back the very same state if it isn't, because actions are plain data that
 * could come from anywhere.
 */
import { isTroopKind } from '../../config/troops'
import type { BuyTroopAction, SetEscortAction, UpgradeGarrisonAction } from '../../core/actions'
import type { GameState } from '../../core/gameState'
import { canBuyTroop, canUpgradeGarrison, garrisonLevel, hasGarrison, levelPrice, troopCap, troopPrice } from './garrison'
import { wholeFromZero } from './troopCounts'
import type { Village } from '../villages'
import { findVillage, replaceVillage } from '../worldMap'
import { pay } from '../../economy/wallet'

/** Hires one troop: pays its price, and the troop waits at home in the village. */
export const buyTroop = (state: GameState, action: BuyTroopAction): GameState => {
  const kind = action.troop
  if (!isTroopKind(kind) || canBuyTroop(state, action.village, kind) !== null) return state
  // canBuyTroop said yes, so the village is there.
  const village = findVillage(state.map, action.village)!
  const paid = pay(state, troopPrice(kind))
  return withVillage(paid, { ...village, troops: { ...village.troops, [kind]: village.troops[kind] + 1 } })
}

/** Upgrades the garrison by one level and pays for it. */
export const upgradeGarrison = (state: GameState, action: UpgradeGarrisonAction): GameState => {
  if (canUpgradeGarrison(state, action.village) !== null) return state
  const village = findVillage(state.map, action.village)!
  // canUpgradeGarrison said yes, so there is a next level and it has a price.
  const paid = pay(state, levelPrice(village)!)
  return withVillage(paid, { ...village, garrisonLevel: garrisonLevel(village) + 1 })
}

/** Sets how many of one troop ride with each convoy: a whole number from 0 up to the garrison's cap. */
export const setEscort = (state: GameState, action: SetEscortAction): GameState => {
  const village = findVillage(state.map, action.village)
  if (!village || !hasGarrison(village) || !isTroopKind(action.troop)) return state
  // The count comes from outside the rules, so it's read as a whole number from 0 up, and no more than the garrison can hold.
  const count = Math.min(troopCap(village), wholeFromZero(action.count))
  return withVillage(state, { ...village, escort: { ...village.escort, [action.troop]: count } })
}

/** The state with this village swapped in for its old copy. */
const withVillage = (state: GameState, village: Village): GameState => {
  return { ...state, map: replaceVillage(state.map, village) }
}
