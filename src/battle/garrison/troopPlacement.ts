/**
 * Placing garrison troops on a fight's map (see fightSetups.ts).
 *
 * The troops go down front line first (PLACING_ORDER): guards, then pirate
 * mercenaries, riflemen, priests and mortarmen. Each one takes the best tile still free, as a score
 * says: the lowest score wins, and on a tie the tile that comes first in the
 * list. So a fight decides where each kind likes to stand just by how it
 * scores tiles (and by the order of the tile list it hands over).
 *
 * Once the free tiles run out, the rest stay back as reserves: they miss the
 * fight, and come home safe afterwards (see survivingTroops in fightSetups.ts).
 */
import { noTroops, type TroopCounts, type TroopKind } from '../../config/troops'
import type { Tile } from '../grid'
import { troopId, troopUnit } from './troops'
import type { BattleUnit } from '../units'

/**
 * The order troops are placed in, front line first: guards take the spots
 * nearest the danger (beside a cart, or by the gate), then the pirates (melee
 * brutes who need to be close to swing their hammers), and mortarmen the furthest.
 */
const PLACING_ORDER: readonly TroopKind[] = ['guard', 'pirate', 'rifleman', 'priest', 'mortarman']

/** How good a tile is for a kind of troop: lower is better. */
export type TileScore = (kind: TroopKind, tile: Tile) => number

/**
 * A score that rates every tile the same, so each troop simply takes the next free
 * tile in the list. For fights whose tile list is already in the order troops should fill it.
 */
export const inListOrder = (): number => {
  return 0
}

/** The troops placed on the map, and how many of each kind didn't fit. */
export interface PlacedTroops {
  units: BattleUnit[]
  reserves: TroopCounts
}

/**
 * Puts the troops (`counts` of each kind, at the garrison's `level`) on the
 * free `tiles`, front line first. The list passed in isn't changed.
 */
export const placeTroops = (counts: TroopCounts, level: number, tiles: readonly Tile[], score: TileScore): PlacedTroops => {
  const free = [...tiles]
  const units: BattleUnit[] = []
  const reserves = noTroops()
  for (const kind of PLACING_ORDER) {
    for (let number = 1; number <= wholeCount(counts[kind]); number++) {
      const tile = takeBestTile(free, (candidate) => score(kind, candidate))
      if (tile) units.push(troopUnit(kind, level, troopId(kind, number), tile))
      else reserves[kind]++
    }
  }
  return { units, reserves }
}

/** Takes the lowest-scoring tile out of `free` (the first one on a tie) and gives it back, or undefined if none are left. */
const takeBestTile = (free: Tile[], score: (tile: Tile) => number): Tile | undefined => {
  if (free.length === 0) return undefined
  const best = free.reduce((chosen, tile) => (score(tile) < score(chosen) ? tile : chosen))
  // splice takes the tile out of the list, so the next troop can't take it too.
  free.splice(free.indexOf(best), 1)
  return best
}

/** A troop count as a whole number, 0 or more (counts are plain data from the save, so the rules check). */
export const wholeCount = (count: number): number => {
  return Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0
}
