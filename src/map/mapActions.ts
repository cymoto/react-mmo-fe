/**
 * The player's commands on the world map: naming the kingdom, building in a
 * village, and setting a village's stockpile. Each checks it's allowed and
 * gives back the same state if it isn't, because actions are plain data
 * that could come from anywhere.
 */
import { BUILDINGS } from '../config/buildings'
import type { BuyBuildingAction, NameKingdomAction, SetStockpileAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { RESOURCE_KINDS, type ResourceKind } from './resources'
import { buildingCost } from './villages'
import { findVillage, replaceVillage } from './worldMap'

/** The longest a kingdom's name can be. */
export const KINGDOM_NAME_MAX = 30

export function nameKingdom(state: GameState, action: NameKingdomAction): GameState {
  const name = String(action.name ?? '').trim().slice(0, KINGDOM_NAME_MAX)
  if (!name) return state
  return { ...state, map: { ...state.map, kingdomName: name } }
}

/** Buys one building in the village, if the player has the copper. */
export function buyBuilding(state: GameState, action: BuyBuildingAction): GameState {
  const village = findVillage(state.map, action.village)
  if (!village || !(action.building in BUILDINGS)) return state
  const cost = buildingCost(village, action.building)
  if (state.copper < cost) return state
  const built = { ...village, buildings: { ...village.buildings, [action.building]: village.buildings[action.building] + 1 } }
  return { ...state, copper: state.copper - cost, map: replaceVillage(state.map, built) }
}

/** Sets how much of a resource the village keeps, as a whole number from 0 up. */
export function setStockpile(state: GameState, action: SetStockpileAction): GameState {
  const village = findVillage(state.map, action.village)
  if (!village || !isResourceKind(action.resource)) return state
  const amount = Math.max(0, Math.floor(Number(action.amount) || 0))
  return { ...state, map: replaceVillage(state.map, { ...village, stockpile: { ...village.stockpile, [action.resource]: amount } }) }
}

function isResourceKind(kind: string): kind is ResourceKind {
  return (RESOURCE_KINDS as readonly string[]).includes(kind)
}
