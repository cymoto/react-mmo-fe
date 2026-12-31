/**
 * Unique heroes config (n, 2026-12-30): characters with their own look, gear and abilities, and
 * their own set quests with dialogue. Finishing a unique hero's quests recruits them for free.
 * They take no roster slot and can't be dismissed. They level up and spend points like any hero,
 * and their unique gear (which can't be swapped) upgrades with money.
 *
 * Everything about a unique hero lives here so more can be added later. The code that uses this
 * is in src/uniqueHeroes/ (rules) and src/ui/uniqueHeroes/ (screens). n's numbers are marked "n";
 * the rest are guesses for the plan's Open questions.
 */
import { priced } from './economy'
import type { Stats } from '../heroes/stats'
import type { HeroLook } from '../heroes/heroLook'
import type { FaeTalentId } from './faeTalents'
import type { StrikeDifficultyName } from './strikeGame'

/** One level of a unique hero's gear: its price to reach this level, and what it gives. */
export interface UniqueGearLevel {
  /** The price in copper to upgrade to this level (level 1 is free: it's what they start with). */
  price: number
  /** Added to the hero's attack at this level. */
  attack: number
  /** Added to the hero's defense at this level. */
  defense: number
}

/** A unique hero's twin pistols: two shots a turn, at the same enemy or two different ones (n). */
export interface TwinPistols {
  name: string
  /** How far each shot reaches, in tiles (n: 5). */
  range: number
  /** Each shot's damage, as a multiple of the musket's (n: 1.5x). */
  musketDamageTimes: number
  /** Shots each turn (n: 2). She can move between and after them (n). */
  shotsPerTurn: number
  /** Gunpowder each shot uses (n: yes, they use gunpowder). */
  gunpowderPerShot: number
}

/** The Dash skill (n): straight up, down, left or right, through enemies and over lakes, never through mountains, onto a free tile. */
export interface DashSkill {
  name: string
  /** The most tiles it covers (n: 6). */
  maxTiles: number
  /**
   * How many of her turns Dash waits after she uses it (n: 3, "only let noelani dash once every 3 turns").
   * She dashes on turn 1 and it's back on turn 4; until then her popup shows it greyed out. 1 means once a
   * turn, 0 means no wait at all. It doesn't hurt the enemies she passes, and she can still shoot after it (n).
   */
  cooldownTurns: number
}

/**
 * A unique hero's fists (Vairess, n 2026-12-31): she flies forward quickly and punches. A lunge
 * up to `lungeTiles` in a straight line (Dash's line rules) onto a tile next to the target, then
 * one melee strike through the strike bar game. It can be parried, and she counter attacks in melee.
 */
export interface FaeFists {
  name: string
  /** Added to her attack stat for a punch (n: +6). */
  attackBonus: number
  /** The stat her punches hit with (n: Agility). */
  attackStat: 'agility' | 'strength'
  /** The most tiles she lunges in a straight line before the punch (n: 3). */
  lungeTiles: number
}

/**
 * A unique hero's huge spiked club (Penelope, n 2026-12-31): a slow, heavy melee smash through the
 * Great Hammer's strike bar game. She can't parry and doesn't counter attack; enemies can parry her.
 * Every hit heals her a share of the damage that landed (see healShare).
 */
export interface SpikedClub {
  name: string
  /** Added to her attack stat for a smash (n: +14; the Great Hammer is +12). */
  attackBonus: number
  /** The stat her smashes hit with (n: Strength). */
  attackStat: 'strength'
  /** The share of the damage that landed (after the enemy's defense) she heals, rounded down, at least 1 on a hit (n: 10%). */
  healShare: number
  /** How hard its strike game is (n: the Great Hammer's, "hard to land, hits hard"; see STRIKE_DIFFICULTIES in strikeGame.ts). */
  strikeDifficulty: StrikeDifficultyName
}

/**
 * The Bodyguard skill (Penelope, n): with an ally on one of the 4 tiles next to her, she takes every
 * hit meant for them until the start of your next turn. Using it takes her attack that turn (n).
 * Once a turn, one ally at a time; it ends when either leaves the other's side or falls.
 */
export interface BodyguardSkill {
  name: string
  /** The colour of the chain drawn between them (n: teal like the game, a CSS colour). */
  chainColor: string
}

/** How many links the Bodyguard chain has between Penelope and her ally on the board (a guess; any number from 3 up looks like a chain; see ui/battle/board/guardChain.ts). */
export const BODYGUARD_CHAIN_LINKS = 6

/**
 * A sprite sheet a unique hero is drawn from in battle only (the battle board and fight cards),
 * instead of her standing sheet (unique/<id>.png, used everywhere else). It's in the same folder,
 * unique/<id>.png with this `id`, and is drawn by scripts/sprites/unique/<id>.mjs at its own frame
 * size and with its own rows (layout.json's battleSheets says which).
 */
export interface UniqueBattleSheet {
  /** The sheet's id, like 'noelani-mounted' (unique/noelani-mounted.png). */
  id: string
  /** The row she plays for a normal attack on a fight card, like 'shoot'. */
  attackRow: string
}

/**
 * One unique hero as written in UNIQUE_HERO_DATA below. Their id is their key there (like
 * `noelani`), so it isn't written again inside. Their quests aren't listed here either: each quest
 * is its own JSON file in src/uniqueHeroes/quests/data/, saying whose quest it is and which step of
 * their chain (see the README there).
 */
export interface UniqueHeroData {
  name: string
  /** Her look, for the art scripts and the info text (n). */
  looks: string
  /**
   * The hero look her round portrait and any plain hero drawing use until her own sheet is drawn
   * (see heroes/heroLook.ts). Her own sprite sheet replaces the body in battle (see sprites/unitSprites.ts).
   */
  look: HeroLook
  /**
   * Her battle sheet, if she has one (see UniqueBattleSheet). Left out, she fights in her standing
   * sheet, playing its shoot-gun row for a normal attack.
   */
  battleSheet?: UniqueBattleSheet
  /** Her starting stats (n: Agility 6, the rest around 3). */
  stats: Stats
  /** The unique weapon and outfit she always wears, named for the screens. */
  outfitName: string
  /** Her twin pistols, if she has them (Noelani). */
  pistols?: TwinPistols
  /** Her fists, if she fights with them (Vairess). */
  fists?: FaeFists
  /** Her Dash skill, if she has it (Noelani). */
  dash?: DashSkill
  /** True when she flies over lakes and mountains like drakes (walls still stop her) (Vairess, n). */
  flies?: boolean
  /**
   * Her Fae talents, in menu order, in place of spells and miracles (Vairess, n): their numbers are
   * in src/config/faeTalents.ts. Each turn she either attacks or uses one talent, never both (n).
   */
  talents?: FaeTalentId[]
  /** Her HP is multiplied by this (1 = the usual formula); a setting to lower it later (n). */
  hpTimes?: number
  /** Her spiked club, if she fights with one (Penelope). */
  club?: SpikedClub
  /** Her Bodyguard skill, if she has it (Penelope). */
  bodyguard?: BodyguardSkill
  /** Added to her usual move range (Penelope, n: -1 because she's heavy). Left out: 0. */
  moveBonus?: number

  /** Gear levels 1 to 5 (n): rising prices, better attack or defense each level. */
  gearLevels: UniqueGearLevel[]
}

/**
 * Every unique hero, by id. A new one is a new entry here (copy Noelani's), plus their pictures
 * and at least one quest file (see src/uniqueHeroes/quests/README.md). Nothing else needs a change:
 * the id type, the list of ids, the Quest board, the admin preview and the battle playground all come from this.
 *
 * `satisfies` checks each entry has the right shape, while TypeScript still remembers the keys
 * (so UniqueHeroId below is exactly the ids written here).
 */
const UNIQUE_HERO_DATA = {
  noelani: {
    name: 'Noelani',
    looks: 'An anime girl with long blue hair, a sleeveless red crop top and baggy white pants, dual wielding pistols (n).',
    // Long blue hair (n); the pale skin is a guess.
    look: { gender: 'female', skin: 'pale', hair: 'long', hairColor: 'blue' },
    // n: "in battle she should be riding a brown horse"; her shot: the horse rears up and turns a
    // little left, then she fires her pistol (scripts/sprites/unique/noelani-mounted.mjs).
    battleSheet: { id: 'noelani-mounted', attackRow: 'shoot' },
    stats: { strength: 3, intelligence: 3, agility: 6, wisdom: 3, faith: 3, toughness: 3 },
    outfitName: 'Noelani’s outfit',
    pistols: { name: 'Twin pistols', range: 5, musketDamageTimes: 1.5, shotsPerTurn: 2, gunpowderPerShot: 1 },
    dash: { name: 'Dash', maxTiles: 6, cooldownTurns: 3 },
    gearLevels: [
      { price: 0, attack: 0, defense: 0 },
      { price: priced(5_000), attack: 1, defense: 1 },
      { price: priced(15_000), attack: 2, defense: 2 },
      { price: priced(45_000), attack: 3, defense: 3 },
      { price: priced(135_000), attack: 4, defense: 4 },
    ],
  },
  vairess: {
    name: 'Vairess',
    looks: 'A small fairy with long pink hair, see-through teal butterfly wings, a green leaf tunic and shorts, and glowing gauntlets (n).',
    look: { gender: 'female', skin: 'pale', hair: 'long', hairColor: 'pink' },
    // n: high damage melee, low HP and low toughness.
    stats: { strength: 3, intelligence: 3, agility: 7, wisdom: 3, faith: 3, toughness: 1 },
    // n: 16 HP to start (Noelani has 22). The usual formula gives her 21 at level 1, and
    // 21 x 0.75 = 15.75, rounded to 16. Dial this up or down to make her sturdier or frailer.
    hpTimes: 0.75,
    outfitName: 'Gossamer wings',
    fists: { name: 'Fae gauntlets', attackBonus: 6, attackStat: 'agility', lungeTiles: 3 },
    flies: true,
    talents: ['fairydust', 'sparkleshield', 'blink', 'faeTrick'],
    // Noelani's prices, +2 attack and +1 defense each level (n).
    gearLevels: [
      { price: 0, attack: 0, defense: 0 },
      { price: priced(5_000), attack: 2, defense: 1 },
      { price: priced(15_000), attack: 4, defense: 2 },
      { price: priced(45_000), attack: 6, defense: 3 },
      { price: priced(135_000), attack: 8, defense: 4 },
    ],
  },
  penelope: {
    name: 'Penelope',
    looks: 'A girl with spiky red hair in a black and white maid dress with apron and headband, carrying a huge spiked club about twice her height on her shoulder (n).',
    look: { gender: 'female', skin: 'pale', hair: 'spiky', hairColor: 'red' },
    // Her club is about twice her height (n), too big for a hero frame, so in battle she has a sheet
    // with 176-pixel frames (scripts/sprites/unique/penelope-battle.mjs). "smash" is her windup smash;
    // the sheet also has a "bodyguard" row (club planted, arm out) and a "cast" row.
    battleSheet: { id: 'penelope-battle', attackRow: 'smash' },
    // Tanky (n's "all good" on the plan): Toughness 7, Strength 8, Agility 2, the rest 3.
    stats: { strength: 8, intelligence: 3, agility: 2, wisdom: 3, faith: 3, toughness: 7 },
    hpTimes: 1,
    moveBonus: -1,
    outfitName: 'Maid outfit',
    club: { name: 'Spiked club', attackBonus: 14, attackStat: 'strength', healShare: 0.1, strikeDifficulty: 'brutal' },
    bodyguard: { name: 'Bodyguard', chainColor: '#2dd4bf' },
    // Noelani's prices, +2 attack and +2 defense each level (n).
    gearLevels: [
      { price: 0, attack: 0, defense: 0 },
      { price: priced(5_000), attack: 2, defense: 2 },
      { price: priced(15_000), attack: 4, defense: 4 },
      { price: priced(45_000), attack: 6, defense: 6 },
      { price: priced(135_000), attack: 8, defense: 8 },
    ],
  },
} satisfies Record<string, UniqueHeroData>

/** The ids of every unique hero: the keys of UNIQUE_HERO_DATA, like 'noelani'. */
export type UniqueHeroId = keyof typeof UNIQUE_HERO_DATA

/** A unique hero with their id, the way the rules and screens use them. */
export interface UniqueHeroConfig extends UniqueHeroData {
  id: UniqueHeroId
}

/** Every unique hero's id, in the order written above (the order the Quest board and screens show them). */
export const UNIQUE_HERO_IDS = Object.keys(UNIQUE_HERO_DATA) as UniqueHeroId[]

/** Every unique hero, by id, each with its id filled in from its key. */
export const UNIQUE_HEROES = Object.fromEntries(UNIQUE_HERO_IDS.map((id) => [id, { ...UNIQUE_HERO_DATA[id], id }])) as Record<UniqueHeroId, UniqueHeroConfig>
