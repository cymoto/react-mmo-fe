/**
 * Words about convoys and bandit camps on the map: the hover text and
 * screen-reader labels of the pictures, and which village a convoy came from.
 */
import type { Convoy } from '../../../map/convoys/convoys'
import { findVillage, type WorldMap } from '../../../map/worldMap'

/** "A convoy from Ashford", with ", ambushed" added while raiders hold it up. */
export const convoyLabel = (villageName: string, ambushed: boolean): string => {
  return `A convoy from ${villageName}${ambushed ? ', ambushed' : ''}`
}

/** "Bandit camp on the road to Ashford". */
export const campLabel = (villageName: string): string => {
  return `Bandit camp on the road to ${villageName}`
}

/** The name of the village a convoy left from, or "a village" if that village is no longer on the map. */
export const convoyOrigin = (map: WorldMap, convoy: Convoy): string => {
  return findVillage(map, convoy.village)?.name ?? 'a village'
}
