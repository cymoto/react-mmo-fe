/**
 * Spells config: every spell the Magic Academy teaches, with all its numbers.
 * Change a number here and the whole game picks it up.
 *
 * - school: 'spell'. pays: 'mp'. cost: the MP it costs, and also how many
 *   magic crystals it uses up from the quest's supplies.
 * - range: how far away the target can be, in steps (for Fireball, the
 *   centre of its square; for Lightning Bolt, how long the line is).
 * - targets: 'enemy' (one enemy), 'ally' (someone on your side), 'area' (a 3 x 3 square),
 *   'line' (a straight line) or 'wall' (a tile to raise ice on).
 * - power: which number makes it stronger. price: what learning it costs, in copper (the base number in priced(...) times PRICE_SCALE, 5, see economy.ts).
 * - learnNeeds: stats needed to learn it. castAgility: Agility (after armor) needed to cast it.
 * - effect: 'damage' (hurts) or 'wall' (raises ice, see battle/iceWall.ts).
 * (Haste moved to the Temple's miracles, see miracles.ts. Which spells the academy has
 * unlocked, and in what order they open, is in spellTrees.ts.)
 *
 * A new spell also needs a picture: add it to scripts/draw-gear-art.mjs, and a place in a path in spellTrees.ts.
 */
import type { SpellInfo } from '../battle/magic/spells'
import { priced } from './economy'

export const SPELL_CONFIG = {
  firebolt: {
    name: 'Firebolt',
    school: 'spell',
    pays: 'mp',
    cost: 3,
    range: 3,
    targets: 'enemy',
    power: 'spellPower',
    price: priced(3_000),
    learnNeeds: { intelligence: 3 },
    effect: 'damage',
    castAgility: 3,
  },
  fireball: {
    name: 'Fireball',
    school: 'spell',
    pays: 'mp',
    cost: 6,
    range: 3,
    targets: 'area',
    power: 'spellPower',
    price: priced(8_000),
    learnNeeds: { intelligence: 5 },
    effect: 'damage',
    castAgility: 4,
  },
  'lightning-bolt': {
    name: 'Lightning Bolt',
    school: 'spell',
    pays: 'mp',
    cost: 4,
    range: 8,
    targets: 'line',
    power: 'spellPower',
    price: priced(5_000),
    learnNeeds: { intelligence: 4 },
    effect: 'damage',
    castAgility: 3,
  },
  'ice-wall': {
    name: 'Ice Wall',
    school: 'spell',
    pays: 'mp',
    cost: 5,
    range: 3,
    targets: 'wall',
    power: 'spellPower',
    price: priced(6_000),
    learnNeeds: { intelligence: 4 },
    effect: 'wall',
    castAgility: 3,
  },
} satisfies Record<string, SpellInfo>

/** An area spell (Fireball) hits the square this many tiles across, centred where it's aimed: 3 is a 3 x 3 square. */
export const AREA_SPELL_SIZE = 3
/** An Ice Wall is this many tiles long, across the way from the caster. */
export const ICE_WALL_LENGTH = 3
/** An Ice Wall melts after this many enemy turns (at the start of your turn after the last one). */
export const ICE_WALL_TURNS = 2
