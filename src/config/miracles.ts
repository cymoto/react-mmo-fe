/**
 * Miracles config: every miracle the Temple teaches, with all its numbers.
 * Change a number here and the whole game picks it up.
 *
 * - school: 'miracle'. pays: 'divinity'. cost: the Divinity it costs, and
 *   also how much reverence it uses up from the quest's supplies.
 * - range: how far away the target can be, in steps. targets: 'ally' (anyone on your side)
 *   or 'fallen' (someone on your side who has fallen).
 * - price: what learning it costs, in copper (the base number in priced(...) times PRICE_SCALE, 5, see economy.ts). learnNeeds: stats needed to learn it.
 * - effect: 'heal' (gives back HP), 'barrier' (the target takes less damage for a few turns),
 *   'revive' (a fallen ally gets back up, see battle/revive.ts) or 'determination'
 *   (the quick-time games are easier for the target for a few turns, see battle/determination.ts).
 *
 * A new miracle also needs a picture: add it to scripts/draw-gear-art.mjs.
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
} satisfies Record<string, SpellInfo>

/** A heal gives back this much, plus HEAL_PER_POWER for each point of miracle power. */
export const HEAL_BASE = 2
export const HEAL_PER_POWER = 2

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
