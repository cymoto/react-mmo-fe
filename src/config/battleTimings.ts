/**
 * Battle timings config: how long a land (grid) battle's moves take on screen, in
 * milliseconds at normal fight speed. The fight speed setting (useFightTime in
 * settings.tsx) stretches or shrinks the fight card's times all the same way.
 * Change a number here and the board and the fight cards pick it up.
 */

/** How long a unit takes to step onto each tile while walking (an adventurer's walk, and an enemy's played back the same). */
export const STEP_MS = 130
/** When, after a fight card opens, the attacker reaches the top of its small jump (the hit lands, and a parry starts). The CSS jump (fight-jump in fightCard.css) matches it. */
export const JUMP_AT_MS = 350
/** How long a fight card without a parry stays up. */
export const SCENE_MS = 1400
