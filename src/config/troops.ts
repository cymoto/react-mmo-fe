/**
 * Garrison troops: the soldiers a village's Garrison can hire. They guard the
 * village against raids and ride with its convoys as escorts, and the player
 * leads them in a battle when a convoy is ambushed or the village is attacked.
 *
 * This file only names the kinds of troop and a "how many of each" shape, so
 * every part of the game agrees on them:
 * - rifleman: combat suit and musket.
 * - guard: chain mail, lance and shield.
 * - mortarman: combat suit and mortar.
 * - priest: cleric robes and holy mace; knows Heal and Barrier.
 * - pirate: the pirate mercenary, shirtless with the great hammer (its look is in troopOutfits.ts).
 * Their battle stats are in troopStats.ts; prices, upkeep and limits in garrison.ts.
 */

/** Every kind of troop, in the order screens list them. */
export const TROOP_KINDS = ['rifleman', 'guard', 'mortarman', 'priest', 'pirate'] as const

export type TroopKind = (typeof TROOP_KINDS)[number]

/** How many of each kind of troop, like { rifleman: 2, guard: 3, mortarman: 0, priest: 1, pirate: 0 }. */
export type TroopCounts = Record<TroopKind, number>

/** No troops of any kind. (A fresh object each time, so changing one never changes another.) */
export const noTroops = (): TroopCounts => {
  return { rifleman: 0, guard: 0, mortarman: 0, priest: 0, pirate: 0 }
}

/** True if the text names a kind of troop. Saves and actions are plain data, so the rules check. */
export const isTroopKind = (text: unknown): text is TroopKind => {
  return typeof text === 'string' && (TROOP_KINDS as readonly string[]).includes(text)
}
