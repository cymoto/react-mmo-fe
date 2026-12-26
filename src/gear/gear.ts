/**
 * Gear: weapons and armor sold at the armory.
 *
 * There are no classes, so any adventurer can use any item, as long as
 * their stats meet what the item needs (like "Strength 3").
 * Every adventurer has two item slots, one weapon and one suit of armor, and
 * a third slot for an amulet (see amulets.ts), which adds stat points they choose.
 *
 * Some items have rules of their own:
 * - Armor comes in weights. Light, medium and heavy armor need more
 *   Toughness and Strength the heavier it is, and each takes some Agility
 *   away. Cloth (robes, vests, the combat suit) has no weight and costs no Agility.
 * - Robes and the combat suit raise a stat while worn.
 * - A dagger hits with Agility instead of Strength.
 * - A lance and shield lets its wearer parry (see battle/parry.ts).
 * - A great hammer hits hardest of all, but its strike game is the hardest and it can't parry.
 * - A bow and a musket hit from further away; a musket can't move and shoot in the same turn.
 * - A mortar hits with Wisdom from 5 to 10 tiles away and fires over
 *   mountains, but it can't move and shoot, and its holder can't dodge.
 *
 * The items and their numbers live in the config files src/config/weapons.ts
 * and src/config/armor.ts (all first guesses, easy to change). Those are the
 * Copper tier; every weapon but the club and every armor also comes in Bronze,
 * Silver, Gold and the 15 gems, each better by a step (src/config/gearTiers.ts).
 *
 * This file is the front door for gear: it holds the types, and passes on
 * (re-exports) the rules, which live in three smaller files:
 * - gearCatalog.ts      the list of items, looking them up, and the slots
 * - wornGear.ts         what worn gear does: stats, attack, defense, weapon rules
 * - gearDescriptions.ts the short lines that say on screen what an item does
 * - gearTiers.ts        the tiers every weapon and armor comes in (Copper up to Red diamond)
 * Other code imports everything from here, so it doesn't need to know that split.
 */
import type { StatName, StatNeeds, Stats } from '../heroes/stats'
import type { StrikeDifficultyName } from '../config/strikeGame'
import type { SpellSchool } from '../battle/magic/spells'
import type { MoneyLike } from '../economy/money'
import type { UpperGearTierId } from './gearTiers'
// `import type` only borrows the type of GEAR, so this file runs no code from gearCatalog.ts.
import type { GEAR } from './gearCatalog'
import type { WornAmulet } from './amulets'

export * from './gearCatalog'
export * from './wornGear'
export * from './gearDescriptions'
export * from './gearTiers'

/** Which slot an item goes in: everyone carries one weapon and wears one suit of armor. */
export type GearSlot = 'weapon' | 'armor'

/** The kinds of bonus gear can give in battle. */
export type BonusKind = 'attack' | 'spellPower' | 'miraclePower' | 'armor'

/** How heavy a suit of armor is. Cloth has no weight at all. */
export type ArmorWeight = 'light' | 'medium' | 'heavy'

/** Everything about one item: what it costs, what it needs, and what it does. */
export interface GearInfo {
  name: string
  slot: GearSlot
  /**
   * The price in copper. The config files write plain numbers (today's Copper tier);
   * a higher tier's price is a BigInt, since a Red diamond item costs far more than a number can hold.
   */
  price: MoneyLike
  /** The lowest stats needed to equip it. A stat that isn't listed isn't needed. */
  needs: StatNeeds
  /** What it adds. "armor" adds to Toughness's cut to physical damage taken. */
  bonus: Partial<Record<BonusKind, number>>
  /** Armor only: light, medium or heavy. Left out for cloth. */
  weight?: ArmorWeight
  /** Stats it raises while worn, like { faith: 2 }. */
  statBonus?: Partial<Stats>
  /** Weapons only: which stat its hits use. Strength unless it says otherwise. */
  attackStat?: StatName
  /** Weapons only: how far away it hits, in steps. 1 (next to you) unless it says otherwise. */
  range?: number
  /** True for a lance and shield: the wearer can parry hits. */
  parries?: boolean
  /**
   * True for a great hammer: far too heavy to block with, so its holder never gets the parry
   * game; enemy melee hits just land. (It wins over `parries`, and the description says "can't parry".)
   */
  cantParry?: boolean
  /**
   * Melee weapons only: how hard the strike game is with it ('normal' if left out). The numbers
   * for each are STRIKE_DIFFICULTIES in src/config/strikeGame.ts; the great hammer is 'brutal'.
   */
  strikeDifficulty?: StrikeDifficultyName
  /**
   * True for a counter-attack weapon (light weapons and the lance and shield): a hero
   * holding it hits back at a melee attacker after parrying every arrow (see counterAttack.ts).
   */
  counters?: boolean
  /** True for a weapon that can't shoot after walking in the same turn (none sold now; enemy riflemen have the rule). */
  cantMoveAndShoot?: boolean
  /** True for a musket: its aim is steadier standing still, a lot shakier after walking (see src/config/aimingGame.ts). */
  bracedAim?: boolean
  /** Weapons only: the closest a target can be, in steps. 1 (next to you) unless it says otherwise. */
  minRange?: number
  /** True for a mortar: its shots arc over mountains, so they don't need a clear line. */
  arcs?: boolean
  /** True for a mortar: its holder can't dodge hits at all. */
  noDodge?: boolean
  /** Weapons only: what each attack uses up from the quest's supplies, like 1 arrow. */
  ammo?: AmmoUse
  /**
   * Weapons only: the kind of magic it powers ('spell' for the oak staff, 'miracle' for the holy mace).
   * A hero casts that kind at full strength only while holding it (see src/config/castingFocus.ts).
   */
  focus?: SpellSchool
}

/** The supplies a weapon can use up. */
export type AmmoKind = 'arrows' | 'gunpowder'

/** What one attack uses up from the quest's supplies, like { kind: 'arrows', perAttack: 1 }. */
export interface AmmoUse {
  kind: AmmoKind
  perAttack: number
}

/** The plain id of an item in the catalog, like 'short-sword' or 'plate-armor': one of the keys of GEAR. */
export type BaseGearId = keyof typeof GEAR

/**
 * The id of an item you can own and wear: the plain id for a Copper item
 * ('plate-armor'), or the plain id, an @ and the tier for any other tier
 * ('plate-armor@sapphire', see gearTiers.ts). The stash and gear slots hold these.
 * (Clubs only come in Copper; isGearId turns down a 'wooden-club@gold'.)
 */
export type GearId = BaseGearId | `${BaseGearId}@${UpperGearTierId}`

/** What one adventurer has equipped: an item id per slot, or null for an empty slot. */
export interface EquippedGear {
  weapon: GearId | null
  armor: GearId | null
  /**
   * The amulet they wear (its tier and where its stat points go, see amulets.ts), or null.
   * Optional because troops, enemies and stand-ins never wear one: missing means none.
   */
  amulet?: WornAmulet | null
}

/** The slots an adventurer has: weapon and armor. Each item goes only in its own. */
export type EquipSlot = GearSlot

/**
 * The battle rules that come with the weapon (see weaponRules in wornGear.ts).
 * A weapon's own second kind of attack, if one is added later, would go here too.
 */
export interface WeaponRules {
  range: number
  minRange: number
  parries: boolean
  counters: boolean
  cantMoveAndShoot: boolean
  arcs: boolean
  noDodge: boolean
  /** The kind of magic it powers ('spell' or 'miracle'), or null. */
  focus: SpellSchool | null
  /** What each attack uses up from the quest's supplies, or null. */
  ammo: AmmoUse | null
}
