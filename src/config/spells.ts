/**
 * Spells config: every spell the Magic Academy teaches, with all its numbers.
 * Change a number here and the whole game picks it up.
 *
 * - school: 'spell'. pays: 'mp'. cost: the MP it costs, and also how many
 *   magic crystals it uses up from the quest's supplies.
 * - range: how far away the target can be, in steps (for Fireball, the
 *   centre of its square; for Lightning Bolt, how long the line is).
 * - targets: 'enemy' (one enemy), 'area' (a 3 x 3 square) or 'line' (a straight line).
 * - power: which number makes it stronger. price: what learning it costs, in copper.
 * - learnNeeds: stats needed to learn it. castAgility: Agility (after armor) needed to cast it.
 * - effect: 'damage' (every spell hurts).
 *
 * A new spell also needs a picture: add it to scripts/draw-gear-art.mjs.
 */
import type { SpellInfo } from '../game/battle/spells'

export const SPELL_CONFIG = {
  firebolt: {
    name: 'Firebolt',
    school: 'spell',
    pays: 'mp',
    cost: 3,
    range: 3,
    targets: 'enemy',
    power: 'spellPower',
    price: 3_000,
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
    price: 8_000,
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
    price: 5_000,
    learnNeeds: { intelligence: 4 },
    effect: 'damage',
    castAgility: 3,
  },
} satisfies Record<string, SpellInfo>
