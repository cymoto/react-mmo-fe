/**
 * Hammer smash config: how the great hammer's attack plays on a fight card.
 * Change a number here and the fight cards pick it up.
 *
 * Every other melee weapon does a quick hop at the target (350 ms up, 350 ms
 * back). The great hammer instead does a big, slow windup and then one heavy
 * smash, in these beats (all in milliseconds at normal fight speed; the fight
 * speed setting stretches or shrinks them all the same way):
 *
 *   1. windup:  the hero leans back, hauling the hammer back and up,
 *   2. hold:    a held beat at the top, hammer raised high, straining,
 *   3. smash:   a fast, heavy drop: the hero lunges in and slams it down,
 *   4. impact:  the moment it lands: the fight card shakes, dust and a crack
 *               burst at the target's feet (the hammer-impact effect), and the
 *               damage number shows,
 *   5. stay down: the hammer stays planted a moment,
 *   6. recover: the hero steps back to where they started.
 *
 * The four frames of the hammer's own swing row (scripts/sprites/weapons/great-hammer.mjs)
 * play across these beats: frame 1 for the windup, frame 2 held at the top,
 * frame 3 for the drop, frame 4 from the impact on.
 *
 * Every number here is a first guess, easy to change.
 */

/**
 * The weapons that smash like this instead of hopping in (their gear ids). Penelope's spiked club
 * (a unique hero's kit, not a gear id) smashes the same way, with these same beats.
 */
export const SMASH_WEAPONS: readonly string[] = ['great-hammer']

/** How long each beat takes, in milliseconds at normal fight speed. */
export const SMASH_TIMING = {
  /** Leaning back and hauling the hammer up. */
  windupMs: 450,
  /** The held beat at the top: long, so the smash feels heavy when it comes. */
  holdMs: 500,
  /** The drop: short and fast, so it hits hard. */
  smashMs: 120,
  /** The hammer stays planted on the ground after it lands. */
  stayDownMs: 300,
  /** Stepping back to the start. */
  recoverMs: 350,
  /** How long the card stays up after the impact, so the damage number can be read (a normal card has about 1050 ms after its hit). */
  cardAfterImpactMs: 1000,
}

/**
 * How far the hero moves. Shifts are a share of the fighter's own size (in %,
 * so they look the same on any screen); turns are in degrees, around the
 * fighter's feet (minus leans back, away from the target).
 */
export const SMASH_POSE = {
  /** Leaning back at the end of the windup. */
  leanBackDegrees: -12,
  /** Shifted back (away from the target) at the end of the windup. */
  leanBackShift: -8,
  /** Lifted up a little at the top, as if rising onto the toes (minus is up). */
  riseAtTop: -5,
  /** Leaning back just a touch further by the end of the hold: straining at the top. */
  strainDegrees: -2,
  /** How far forward the hero lunges into the smash (the normal hop goes 35%). */
  lungeShift: 40,
  /** Tipped forward over the hammer as it lands. */
  smashDegrees: 6,
}

/** The fight card's shake when the hammer lands. */
export const SMASH_SHAKE = {
  /** How long it shakes. */
  ms: 320,
  /** How far it jolts at first, in screen pixels (it dies down to nothing). */
  px: 7,
  /** How many jolts back and forth. */
  jolts: 6,
}

/** On the Info tab's Animations page, the pause between one smash and the next, in milliseconds. */
export const SMASH_PREVIEW_REST_MS = 700
