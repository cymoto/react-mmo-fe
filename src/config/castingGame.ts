/**
 * Casting game config: the little game an adventurer plays to cast a spell.
 * Change a number here and the whole game picks it up.
 *
 * Casting a spell (not a miracle) goes in two steps on the screen:
 * 1. Typing: four Latin-sounding words (the incantation) show up, and the
 *    player types them. One wrong letter, or taking too long, and the spell fizzles.
 * 2. The circle timer: a hand sweeps round a circle, and the player stops it
 *    (Space, a click or a tap) on the marked zone. Stopping too far from the
 *    middle of the zone, or not at all, makes the spell fizzle.
 *
 * How fast the typing was and how close the hand stopped to the middle make
 * the cast's power: a multiplier on the spell's damage, from WEAKEST_CAST to
 * STRONGEST_CAST. A fizzled spell does nothing and costs no MP or crystals,
 * but the adventurer's turn is used up.
 *
 * Every number here is a first guess, easy to change.
 */

/** The words an incantation is made from. Four different ones are picked for each cast (see battle/incantation.ts). */
export const INCANTATION_WORDS = [
  'ignis',
  'flamma',
  'ardor',
  'fulgur',
  'fulmen',
  'tonitrus',
  'glacies',
  'frigus',
  'ventus',
  'procella',
  'lumen',
  'umbra',
  'stella',
  'caelum',
  'aether',
  'terra',
  'aqua',
  'arcanum',
  'potentia',
  'virtus',
  'spiritus',
  'verbum',
  'radius',
  'celeritas',
  'murus',
  'sanguis',
  'nox',
  'vis',
] as const

/** How many words each incantation has. */
export const WORDS_PER_CAST = 4

/** Typing slower than this (letters per second, counted from when the words show up) scores 0 for speed. */
export const SLOW_LETTERS_PER_SECOND = 1.5
/** Typing at least this fast scores full marks for speed. (About 5 seconds for a 24-letter incantation.) */
export const FAST_LETTERS_PER_SECOND = 5
/** Taking longer than this to type the incantation makes the spell fizzle. */
export const TYPING_LIMIT_SECONDS = 20

/**
 * How far the hand stopped from the middle of the zone is measured as a share of the
 * whole circle: 0 is dead centre, 0.5 is the opposite side.
 * Within PERFECT_MISS (about 4 degrees) scores full marks for the timer.
 */
export const PERFECT_MISS = 0.01
/** At least this far away (about 36 degrees, either side) and the spell fizzles. */
export const FIZZLE_MISS = 0.1

/** How much of the cast's score comes from typing speed (the rest comes from the timer). 0.5 = half and half. */
export const TYPING_SHARE = 0.5

/** The power of the worst cast that still works: its damage is multiplied by this. */
export const WEAKEST_CAST = 0.75
/** The power of a fast, perfect cast. */
export const STRONGEST_CAST = 1.25

/** How long the timer's hand takes to go once round the circle, at normal fight speed (the fight speed setting stretches it). */
export const TIMER_TURN_MS = 1600
/** The hand goes round this many times; not stopped by then, the spell fizzles. */
export const TIMER_TURNS = 2
/** How far off the hand counts as when it went round TIMER_TURNS times without a stop (or the typing failed): 0.5 = the far side of the circle. */
export const RAN_OUT_MISS = 0.5

/** How long the card shows the cast's power (or the fizzle) before the spell goes off, at normal fight speed. */
export const CAST_RESULT_MS = 900
