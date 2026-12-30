/**
 * Miracles config: every miracle the Temple teaches, with all its numbers.
 * Change a number here and the whole game picks it up.
 *
 * - school: 'miracle'. pays: 'divinity'. cost: the Divinity it costs, and
 *   also how much reverence it uses up from the quest's supplies.
 * - range: how far away the target can be, in steps. targets: 'ally' (anyone on your side)
 *   or 'fallen' (someone on your side who has fallen).
 * - price: what learning it costs, in copper (the base number in priced(...) times PRICE_SCALE, 5, see economy.ts). learnNeeds: stats needed to learn it.
 * - effect: 'heal' (gives back HP; how much is in HEAL_AMOUNTS below), 'barrier' (the target takes less damage for a few turns),
 *   'haste' (the target walks farther for a few turns, see battle/haste.ts),
 *   'revive' (a fallen ally gets back up, see battle/revive.ts) or 'determination'
 *   (the quick-time games are easier for the target for a few turns, see battle/determination.ts).
 *
 * Which miracles the temple has unlocked, and in what order they open, is in spellTrees.ts.
 * A new miracle also needs a picture: add it to scripts/draw-gear-art.mjs, and a place in a path in spellTrees.ts.
 */
import type { SpellInfo } from '../battle/magic/spells'
import { priced } from './economy'

export const MIRACLE_CONFIG = {
  heal: {
    name: 'Heal',
    school: 'miracle',
    pays: 'divinity',
    cost: 3,
    range: 2,
    targets: 'ally',
    power: 'miraclePower',
    price: priced(3_000),
    learnNeeds: { faith: 3 },
    castAgility: 0,
    effect: 'heal',
  },
  // A stronger Heal, next on the heal path after Heal (n). Every number here is a first guess.
  'greater-heal': {
    name: 'Greater Heal',
    school: 'miracle',
    pays: 'divinity',
    cost: 5,
    range: 2,
    targets: 'ally',
    power: 'miraclePower',
    price: priced(5_000),
    learnNeeds: { faith: 4 },
    castAgility: 0,
    effect: 'heal',
  },
  revive: {
    name: 'Revive',
    school: 'miracle',
    pays: 'divinity',
    cost: 5,
    range: 1,
    targets: 'fallen',
    power: 'miraclePower',
    price: priced(8_000),
    learnNeeds: { faith: 5 },
    castAgility: 0,
    effect: 'revive',
  },
  determination: {
    name: 'Determination',
    school: 'miracle',
    pays: 'divinity',
    cost: 2,
    range: 3,
    targets: 'ally',
    power: 'miraclePower',
    price: priced(5_000),
    learnNeeds: { faith: 4 },
    castAgility: 0,
    effect: 'determination',
  },
  // Haste was a Magic Academy spell (4 MP, Intelligence 3); n moved it to the Temple.
  // Its effect is the same. Faith 4 to learn is a guess (like Determination's).
  haste: {
    name: 'Haste',
    school: 'miracle',
    pays: 'divinity',
    cost: 4,
    range: 3,
    targets: 'ally',
    power: 'miraclePower',
    price: priced(4_000),
    learnNeeds: { faith: 4 },
    castAgility: 0,
    effect: 'haste',
  },
  barrier: {
    name: 'Barrier',
    school: 'miracle',
    pays: 'divinity',
    cost: 2,
    range: 3,
    targets: 'ally',
    power: 'miraclePower',
    price: priced(4_000),
    learnNeeds: { faith: 4 },
    castAgility: 0,
    effect: 'barrier',
  },
} satisfies Record<string, SpellInfo>

/** A heal gives back this much, plus HEAL_PER_POWER for each point of miracle power. */
export const HEAL_BASE = 2
export const HEAL_PER_POWER = 2
/** Greater Heal gives back this much, plus GREATER_HEAL_PER_POWER for each point of miracle power (guesses). */
export const GREATER_HEAL_BASE = 5
export const GREATER_HEAL_PER_POWER = 3

/** How much each healing miracle gives back, by id. A miracle with effect 'heal' that isn't listed heals like Heal. */
export const HEAL_AMOUNTS: Partial<Record<string, { base: number; perPower: number }>> = {
  heal: { base: HEAL_BASE, perPower: HEAL_PER_POWER },
  'greater-heal': { base: GREATER_HEAL_BASE, perPower: GREATER_HEAL_PER_POWER },
}

/** A hasted unit walks this many more tiles each turn. */
export const HASTE_MOVE = 2
/** Haste lasts this many of your turns after the one it's cast on (and the rest of that one, if the target hasn't walked yet). */
export const HASTE_TURNS = 2

/** A revived ally gets back up with this share of their most HP (0.5 = half), at least 1. */
export const REVIVE_HP_SHARE = 0.5

/** While a Barrier is up, every hit the unit takes is this much smaller (never below 0). */
export const BARRIER_BLOCK = 1
/** A Barrier lasts this many of your turns: it goes down by one at the start of each of your turns. */
export const BARRIER_TURNS = 3

/**
 * Determination lasts the rest of the turn it's cast on (handy if the target hasn't
 * attacked yet), then this many more of your turns. Like Haste, it goes down by one
 * at the start of each of your turns. Casting it again starts it over (it doesn't stack).
 */
export const DETERMINATION_TURNS = 3
/**
 * While Determination is up, the strike game's marker (melee attacks) is this much as
 * restless as usual (0.5 = half as fast and jumpy), on top of Toughness and Strength.
 */
export const DETERMINATION_STRIKE_CALM = 0.5
/** While Determination is up, the aiming game's crosshair (ranged attacks) drifts this much as far as usual (0.6 = 40% less). */
export const DETERMINATION_AIM_SHAKE = 0.6
