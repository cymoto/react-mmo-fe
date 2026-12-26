/**
 * Boarding battle config: every number the fight on deck uses (src/battle/boarding/
 * and src/naval/boarding.ts). Change a number here and the rules and screens pick it up.
 *
 * n's plan (Dec 26): a ship beside an enemy ship can Board it. Then the fight is
 * played out on the defending ship's deck, as a grid battle like the land battles:
 * - the boarders (the invaders) bring their riflemen and their captain,
 * - the defenders bring their riflemen, their crew (who fight only with wooden
 *   clubs) and their captain.
 * Every ship needs a captain: the player's are heroes (assigned at the Shipyard),
 * the pirates' is a Pirate Captain with a pistol and a sword who uses both each turn.
 * A side wins by beating the other side's captain, and the winner takes the ship.
 * Every rifleman, on both sides, can use a potion to heal the unit next to them.
 *
 * Numbers marked "n" are n's; every other number is a first guess (marked "guess").
 */
import type { ShipKind } from './port'
import { WEAPONS } from './weapons'

// ---------------------------------------------------------------------------
// The deck
// ---------------------------------------------------------------------------

/**
 * How big the deck is, by the kind of the ship being boarded: a square this many
 * tiles a side (n: about 6 x 6 for a Skiff or Transport up to 10 x 10 for a Ship of
 * the Line; the sizes between are guesses).
 */
export const DECK_SIZE: Record<ShipKind, number> = {
  transport: 6,
  skiff: 6,
  skirmisher: 7,
  escort: 8,
  raider: 9,
  'ship-of-the-line': 10,
}

/**
 * How many masts stand on the deck, down its middle column (guess). A mast is a
 * blocked tile: nobody walks onto it, and shots can't pass it (like a mountain).
 */
export const DECK_MASTS: Record<ShipKind, number> = {
  transport: 1,
  skiff: 1,
  skirmisher: 2,
  escort: 2,
  raider: 2,
  'ship-of-the-line': 3,
}

/**
 * The challenge rating the pirates on deck fight at (guess: 1, the plain numbers in
 * src/config/enemies.ts). A bigger number makes every pirate tougher (see challengeRating.ts).
 */
export const BOARDING_PIRATE_CR = 1

// ---------------------------------------------------------------------------
// Potions
// ---------------------------------------------------------------------------

/** How many potions each rifleman carries into a boarding battle (n: 2). */
export const POTIONS_PER_RIFLEMAN = 2
/** How much HP one potion gives back (guess). It never heals past the unit's most HP. */
export const POTION_HEAL = 8
/** How far away the unit a potion is used on can be: 1 = right next to the rifleman (n: "the unit next to them"). */
export const POTION_RANGE = 1
/**
 * A pirate rifleman uses a potion instead of fighting when an ally next to it is
 * down to this share of its most HP or less (guess: half).
 */
export const AI_POTION_HP_SHARE = 0.5

// ---------------------------------------------------------------------------
// The Pirate Captain
// ---------------------------------------------------------------------------

/**
 * How far the Pirate Captain's pistol reaches: half a musket's range (n), rounded down.
 * The musket's range is in src/config/weapons.ts (4), so the pistol reaches 2.
 */
export const PISTOL_RANGE = Math.floor((WEAPONS.musket.range ?? 1) / 2)
/**
 * How hard the pistol hits: the same as a pirate rifleman's musket (n: "the same damage").
 * It's the rifleman enemy class's attack (6, src/config/enemyClasses.ts).
 */
export const PISTOL_ATTACK = 6

// ---------------------------------------------------------------------------
// The player's men on deck
// ---------------------------------------------------------------------------

/**
 * A sailor of the player's crew, on deck (n: crew fight only with wooden clubs).
 * Its stats are guesses: a little stronger than a farmhand, no armor, quick on its feet.
 * It's drawn in a padded vest (a picture only: it counts as no armor in battle).
 */
export const SAILOR_LOADOUT = {
  name: 'Sailor',
  weapon: 'wooden-club',
  outfitArmor: 'padded-vest',
  stats: { strength: 3, intelligence: 1, agility: 3, wisdom: 1, faith: 1, toughness: 2 },
} as const

/**
 * The stand-in captain the naval playground's ships get, since the playground has no
 * heroes to assign (guess: a sturdy swordsman in chain mail). The port's ships are
 * always captained by real heroes.
 */
export const PLAYGROUND_CAPTAIN_LOADOUT = {
  name: 'Captain',
  weapon: 'short-sword',
  armor: 'chain-mail',
  stats: { strength: 6, intelligence: 2, agility: 4, wisdom: 3, faith: 2, toughness: 6 },
} as const
