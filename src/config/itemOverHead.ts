/**
 * The item over the head: in a battle, when someone uses an item (the action menu's Item
 * choice, like a potion, or an enemy drinking one), the fight card shows the item's picture
 * rising over the head of the one using it, then fading away
 * (src/ui/battle/fightCard/itemOverHead.ts and ItemOverHead.tsx).
 *
 * All times are milliseconds at normal speed; the fight speed setting stretches them.
 * With the computer's reduce-motion setting on, the picture doesn't rise: it only shows and fades.
 */
export const ITEM_OVER_HEAD = {
  /** How long after the card opens the picture starts to rise (guess: at once). */
  delayMs: 0,
  /** How long it takes to rise and fade away (n: "about a second"). It must end before the card closes (SCENE_MS). */
  showMs: 1000,
  /** How far it rises, as a share of the picture's own height (guess: 60%). It starts just over the head, clear of the "+5". */
  risePercent: 60,
}
