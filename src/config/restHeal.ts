/**
 * Resting in place: the chaos siren's way of getting her HP back (see src/battle/restHeal.ts
 * and the 'resting' AI mode in src/battle/ai/modes/stateMachine.ts). Both numbers are first guesses.
 */

/** At the end of a turn on which she neither walked nor attacked, she gets back this share of her most HP (0.25 = 25%), rounded, at least 1. */
export const REST_HEAL_SHARE = 0.25

/**
 * A badly hurt siren stops running once no adventurer or troop is within this many steps
 * (walking around mountains and lakes), and rests there instead. Further away than a hero can
 * usually walk and hit in one turn, so she gets a turn's rest before anyone reaches her.
 */
export const REST_SAFE_STEPS = 6
