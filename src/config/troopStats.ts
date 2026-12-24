/**
 * Troop stats config: what each garrison troop wears and carries, its six
 * stats, and how much stronger every troop gets with each garrison level.
 * Change a number here and the whole game picks it up.
 *
 * Troops are built into battle units the same way adventurers are (see
 * src/battle/troops.ts): their gear goes through the armory's rules, so a
 * rifleman really can't move and shoot, a guard parries, and so on. That
 * means each troop's stats must meet its gear's needs (the tests check it):
 * - combat suit: Agility 2 (and it gives +2 Agility),
 * - chain mail: Toughness 4 and Strength 4 (and it takes 3 Agility away),
 * - cleric robes: Faith 2 (and they give +2 Faith),
 * - musket: Wisdom 4. Mortar: Wisdom 5. Lance and shield: Strength 3, Toughness 2.
 *   Holy mace: Faith 3, Strength 2. Heal is learned with Faith 3, Barrier with Faith 4.
 *   Great hammer: Strength 10.
 *
 * The stats are picked to "match the equipment" (first guesses, easy to change):
 * the rifleman has the Wisdom a musket wants, the guard is tough and strong
 * for chain mail and a lance, the mortarman has the Wisdom a mortar hits
 * with, the priest has the Faith for miracles, and the pirate mercenary has
 * the huge Strength a great hammer needs.
 */
import type { GearId } from '../gear/gear'
import type { Stats } from '../heroes/stats'
import type { SpellId } from '../battle/magic/spells'
import type { TroopOutfitId } from './troopOutfits'
import type { TroopKind } from './troops'

/** One kind of troop: its name, its gear (ids from src/config/armor.ts and weapons.ts), its spells and its stats. */
export interface TroopLoadout {
  /** The name shown on screen; each troop adds its number, like "Guard 2". */
  name: string
  /**
   * What it wears: armor from the armory, or an outfit only troops wear (troopOutfits.ts), which is
   * only a picture: the battle rules count a troop in an outfit as wearing no armor.
   */
  armor: GearId | TroopOutfitId
  weapon: GearId
  /** The miracles it knows (only the priest has any). */
  spells: SpellId[]
  /** Its own six stats, before gear (the combat suit, chain mail and robes change them in battle). */
  stats: Stats
}

export const TROOP_LOADOUTS: Record<TroopKind, TroopLoadout> = {
  rifleman: {
    name: 'Rifleman',
    armor: 'combat-suit',
    weapon: 'musket',
    spells: [],
    // Wisdom 10: a musket needs 4, and Wisdom steadies its aim, so a rifleman is a steady shot
    // (n found Wisdom 5 far too hard to hit with). Agility 4, +2 from the suit, so it dodges and walks 4.
    // Strength 2 is what its musket hits with: attack 2 + the musket's 6 = 8. Toughness 2: not much armor.
    stats: { strength: 2, intelligence: 1, agility: 4, wisdom: 10, faith: 1, toughness: 2 },
  },
  guard: {
    name: 'Guard',
    armor: 'chain-mail',
    weapon: 'lance-and-shield',
    spells: [],
    // Strength 5 and Toughness 5 for chain mail (it needs 4 and 4) and the lance (3 and 2).
    // That makes it the toughest troop: defense 5 + mail 4 + shield 1 = 10, and the most HP.
    // Chain mail takes 3 of its 4 Agility, so it's slow to dodge.
    stats: { strength: 5, intelligence: 1, agility: 4, wisdom: 2, faith: 1, toughness: 5 },
  },
  mortarman: {
    name: 'Mortarman',
    armor: 'combat-suit',
    weapon: 'mortar',
    spells: [],
    // Wisdom 6 for the mortar (it needs 5), and the mortar hits with Wisdom: 6 + 7 = 13, the hardest hitter.
    // It can't hit anyone within 1 tile and can't dodge while it carries the mortar.
    stats: { strength: 3, intelligence: 1, agility: 2, wisdom: 6, faith: 1, toughness: 3 },
  },
  priest: {
    name: 'Priest',
    armor: 'cleric-robes',
    weapon: 'holy-mace',
    spells: ['heal', 'barrier'],
    // Faith 4 to know Barrier (Heal needs 3), +2 from the robes: 6 Faith gives 12 Divinity
    // and miracle power 6 + the mace's 2 = 8. Strength 3 for the mace (it needs 2).
    stats: { strength: 3, intelligence: 2, agility: 2, wisdom: 3, faith: 4, toughness: 2 },
  },
  // n: "Add a pirate mercenary garrison guard type it's a buff shirtless guy who uses big hammer".
  pirate: {
    name: 'Pirate mercenary',
    // Shirtless: its garb is only a picture, so it has no armor (defense is just its Toughness).
    armor: 'pirate-garb',
    weapon: 'great-hammer',
    spells: [],
    // Strength 10 for the great hammer (it needs 10): attack 10 + the hammer's 12 = 22, by far the hardest hitter,
    // but the hammer can't parry and its strike game is brutal. Toughness 4 and all that Strength give the most HP
    // (10 + 3 x 4 + 10 + 5 = 37), though with no armor its defense is only 4. Agility 1: slow, it walks 3.
    stats: { strength: 10, intelligence: 1, agility: 1, wisdom: 1, faith: 1, toughness: 4 },
  },
}

/**
 * What each garrison level above 1 adds to every troop, whatever its kind
 * (n: "each level: more HP, attack and defense for every troop").
 * A level 3 garrison's troops get twice this. First guesses.
 */
export const TROOP_LEVEL_BONUS = {
  /** More HP: about a fifth of a rifleman's level 1 HP. */
  hp: 4,
  /** Hits 1 harder. */
  attack: 1,
  /** Takes 1 less from each physical hit. */
  defense: 1,
}

/** Troops have no adventurer levels; their HP is worked out as if they were level 1 adventurers (see maxHp in heroes/stats.ts). */
export const TROOP_HP_LEVEL = 1
