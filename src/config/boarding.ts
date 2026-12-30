/**
 * Boarding battle config: every number the fight on deck uses (src/battle/boarding/
 * and src/naval/boarding/boarding.ts). Change a number here and the rules and screens pick it up.
 *
 * n's plan (Dec 26): a ship beside an enemy ship can Board it. Then the fight is
 * played out on the defending ship's deck, as a grid battle like the land battles:
 * - the boarders (the invaders) bring their riflemen and their captain,
 * - the defenders bring their riflemen, their crew (who fight only with wooden
 *   clubs) and their captain.
 * Every ship has a captain: the player's are heroes (assigned at the Shipyard), or the
 * default captain on a ship with no hero (DEFAULT_CAPTAIN below);
 * the pirates' is a Pirate Captain with a pistol and a sword who uses both each turn.
 * A side wins by beating the other side's captain, and the winner takes the ship.
 * Every pirate rifleman carries potions to heal the pirates next to them (and the player's
 * captain carries whatever items they were given in the Barracks).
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

/**
 * How many potions each pirate rifleman carries into a boarding battle (n: 2). They're items like
 * the Bazaar's potions (src/config/items.ts). The player's riflemen bring none of their own: on
 * deck, the potions are the ones your captain hero was given in the Barracks.
 */
export const PIRATE_RIFLEMAN_POTIONS = 2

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
 * It's drawn from its own sheet, a navy sailor's shirt and cap (enemies/navy_sailor.png); its padded
 * vest outfit (a picture only: it counts as no armor in battle) is only drawn for a sailor from an old save.
 */
export const SAILOR_LOADOUT = {
  name: 'Sailor',
  weapon: 'wooden-club',
  outfitArmor: 'padded-vest',
  stats: { strength: 3, intelligence: 1, agility: 3, wisdom: 1, faith: 1, toughness: 2 },
} as const

/**
 * The default captain (n: "make it so ships don't need a hero assigned"): a ship with no hero
 * assigned at the Shipyard sails with this naval officer instead. He's weaker than a hero
 * (guess: each stat a little below a fresh hero's, who rolls 1 to 6 for each, so about 3.5),
 * and fights on deck like the Pirate Captain with a sword and a pistol, both in the same turn: on your
 * turn they're two actions, Shoot (the pistol) and Attack (the sword), with a walk between them if you
 * like (see src/battle/boarding/captainTurn.ts). His pistol uses no gunpowder (guess). He wears no armor (his white and blue uniform is
 * only a picture). If he falls on deck he's only knocked out: he's back for the next fight, at no cost.
 * The naval playground's ships sail with him too (the playground has no heroes to assign).
 */
export const DEFAULT_CAPTAIN = {
  name: 'Captain',
  weapon: 'short-sword',
  stats: { strength: 4, intelligence: 2, agility: 3, wisdom: 3, faith: 2, toughness: 4 },
  /** How hard his pistol hits (guess: a little below the Pirate Captain's PISTOL_ATTACK of 6). It reaches PISTOL_RANGE, like the pirate's. */
  pistolAttack: 5,
} as const
