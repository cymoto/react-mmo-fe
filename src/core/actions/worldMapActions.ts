/**
 * Actions on the world map: buildings, the kingdom's name, stockpiles,
 * garrisons and their troops, and the fights they have to fight. Their rules
 * are in map/mapActions.ts, map/garrison/garrisonActions.ts and map/raids/fightBattles.ts.
 */
import type { TroopKind } from '../../config/troops'
import type { BuildingKind, ResourceKind } from '../../map/resources'

/** Buy one building in a village on the world map, if the player can afford it. */
export interface BuyBuildingAction {
  type: 'buyBuilding'
  /** The village's id, like "v2". */
  village: string
  building: BuildingKind
  player: string
}

/** Give the kingdom in the middle of the map its name. */
export interface NameKingdomAction {
  type: 'nameKingdom'
  name: string
  player: string
}

/** Set how much of one resource a village keeps when its convoy leaves. */
export interface SetStockpileAction {
  type: 'setStockpile'
  village: string
  resource: ResourceKind
  amount: number
  player: string
}

// --- Garrisons and their troops (map/garrison/garrisonActions.ts) ---

/** Hire one troop of a kind in a village's garrison (needs a garrison, room in it, and the copper). */
export interface BuyTroopAction {
  type: 'buyTroop'
  /** The village's id, like "v2". */
  village: string
  troop: TroopKind
  player: string
}

/** Raise a village's garrison by one level (more room for troops, fewer raids, tougher troops). */
export interface UpgradeGarrisonAction {
  type: 'upgradeGarrison'
  village: string
  player: string
}

/** Set how many of one kind of troop ride with each of the village's convoys (0 up to the garrison's cap). */
export interface SetEscortAction {
  type: 'setEscort'
  village: string
  troop: TroopKind
  count: number
  player: string
}

/** The player has seen how the last fight's battle ended, so the battle screen closes. */
export interface DismissFightResultAction {
  type: 'dismissFightResult'
  player: string
}

/** Start the battle of a fight waiting in the Mail (an ambushed convoy or an attacked village). Only one battle runs at a time. */
export interface StartFightAction {
  type: 'startFight'
  /** The fight's id, like "f2" (see map/raids/fights.ts). */
  fight: string
  player: string
}
