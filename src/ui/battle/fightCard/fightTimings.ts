/**
 * How long the fight cards' moves take, in milliseconds at normal speed. The
 * fight speed setting (useFightTime in settings.tsx) stretches or shrinks
 * them all the same way. The CSS jump (fight-jump in fightCard.css) matches them.
 */

/** When, after the card opens, the attacker reaches the top of its jump. */
export const JUMP_AT_MS = 350
/** How long the attacker's whole jump takes: twice JUMP_AT_MS (up, then back down). */
export const JUMP_MS = 2 * JUMP_AT_MS
/** How long a card without a parry stays up. */
export const SCENE_MS = 1400
