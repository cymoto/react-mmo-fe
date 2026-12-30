/**
 * The plain parts of the item over the head (drawn by ItemOverHead.tsx): when a fight card
 * plays someone using an item, which item's picture rises over their head, and how long it
 * takes. The numbers are in src/config/itemOverHead.ts. Nothing here touches the page, so
 * it can all be tested.
 */
import type { FightScene } from '../../../battle/scenes/scenes'
import { ITEM_OVER_HEAD } from '../../../config/itemOverHead'
import { itemUsedIn } from '../../../items/battleItems'
import type { ItemId } from '../../../items/items'

/** How the picture moves: when it starts, how long it takes, and how far up it goes (a share of the picture's own height). */
export interface ItemOverHeadTiming {
  delayMs: number
  durationMs: number
  risePercent: number
}

/** The item whose picture shows over the one acting in this scene, or null when nobody used an item. */
export const itemOverHeadFor = (scene: FightScene): ItemId | null => {
  return itemUsedIn(scene.action)
}

/**
 * The picture's timing. `time` is the fight speed setting's multiplier (1 at normal speed).
 * With `reducedMotion` (the computer's reduce-motion setting) it stays where it is and only fades.
 */
export const itemOverHeadTiming = (time: number, reducedMotion: boolean): ItemOverHeadTiming => {
  return {
    delayMs: ITEM_OVER_HEAD.delayMs * time,
    durationMs: ITEM_OVER_HEAD.showMs * time,
    risePercent: reducedMotion ? 0 : ITEM_OVER_HEAD.risePercent,
  }
}
