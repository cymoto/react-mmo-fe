/**
 * The player's commands on the world map: naming the kingdom, building in a
 * village, and setting a village's stockpile. (Hiring troops and the like
 * are in map/garrison/garrisonActions.ts.) Each checks it's allowed and
 * gives back the same state if it isn't, because actions are plain data
 * that could come from anywhere.
 */
import { BUILDINGS } from '../config/buildings'
import { GARRISON_START_LEVEL } from '../config/garrison'
import type { BuyBuildingAction, NameKingdomAction, SetStockpileAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { RESOURCE_KINDS, type BuildingKind, type ResourceKind } from './resources'
import { hasGarrison } from './garrison/garrison'
import { buildingCost, withOneMore, type Village } from './villages'
import { findVillage, replaceVillage } from './worldMap'
import { canAfford, pay } from '../economy/wallet'

/** The longest a kingdom's name can be. */
export const KINGDOM_NAME_MAX = 30

/** Names the kingdom. An empty name (or only spaces) is ignored. */
export const nameKingdom = (state: GameState, action: NameKingdomAction): GameState => {
  const name = cleanKingdomName(action.name)
  if (!name) return state
  return { ...state, map: { ...state.map, kingdomName: name } }
}

/** The name without spaces at the ends, cut to KINGDOM_NAME_MAX letters. Anything that isn't text is turned into text first. */
const cleanKingdomName = (name: unknown): string => {
  return String(name ?? '').trim().slice(0, KINGDOM_NAME_MAX)
}

/**
 * Buys one building in the village, if the player has the copper.
 * A village has one garrison at most (it's upgraded instead, see
 * map/garrison/garrisonActions.ts), so a second one is refused. A new garrison starts at level 1.
 */
export const buyBuilding = (state: GameState, action: BuyBuildingAction): GameState => {
  const village = findVillage(state.map, action.village)
  if (!village || !isBuildingKind(action.building)) return state
  if (action.building === 'garrison' && hasGarrison(village)) return state
  const cost = buildingCost(village, action.building)
  if (!canAfford(state, cost)) return state
  return { ...pay(state, cost), map: replaceVillage(state.map, withOneBuilt(village, action.building)) }
}

/** The village with one more building of this kind, built (a new garrison starts at its first level). */
const withOneBuilt = (village: Village, kind: BuildingKind): Village => {
  const grown = withOneMore(village, kind)
  return kind === 'garrison' ? { ...grown, garrisonLevel: GARRISON_START_LEVEL } : grown
}

/** Sets how much of a resource the village keeps, as a whole number from 0 up. */
export const setStockpile = (state: GameState, action: SetStockpileAction): GameState => {
  const village = findVillage(state.map, action.village)
  if (!village || !isResourceKind(action.resource)) return state
  const stockpile = { ...village.stockpile, [action.resource]: wholeAmountFromZero(action.amount) }
  return { ...state, map: replaceVillage(state.map, { ...village, stockpile }) }
}

/**
 * Any amount as a whole number of 0 or more (rounded down). Unlike
 * wholeFromZero in map/garrison/troopCounts.ts, text holding a number (like "12") counts
 * as that number; anything else that isn't a number counts as 0.
 */
const wholeAmountFromZero = (amount: unknown): number => {
  return Math.max(0, Math.floor(Number(amount) || 0))
}

/**
 * True if this is one of the building kinds in the config (an action could name anything).
 * (`in` also finds names every object has, like "toString"; kept as it is so the rules don't change.)
 */
const isBuildingKind = (kind: string): kind is BuildingKind => {
  return kind in BUILDINGS
}

/** True if this is one of the five resources (an action could name anything). */
const isResourceKind = (kind: string): kind is ResourceKind => {
  return (RESOURCE_KINDS as readonly string[]).includes(kind)
}
