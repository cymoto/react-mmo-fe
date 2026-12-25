/**
 * Weapons config: every weapon the armory sells, with all its numbers.
 * Change a number here and the whole game picks it up.
 *
 * Each line:
 * - name: shown on screen. slot: always 'weapon' (everyone carries just one weapon).
 * - price: in copper, the base number in priced(...) times PRICE_SCALE (5, see economy.ts) (100 copper = 1 bronze, 100 bronze = 1 silver).
 * - needs: the lowest stats to equip it, like { strength: 3 }.
 * - bonus: what it adds: attack, spellPower, miraclePower or armor.
 * - attackStat: the stat its hits use, if not Strength.
 * - range / minRange: how far and how close it can hit, in steps (both 1 if left out).
 * - parries: lets the holder parry hits (the arrow game). cantParry: the holder never can (the great hammer).
 * - strikeDifficulty: how hard its melee strike game is, 'normal' if left out (see STRIKE_DIFFICULTIES in strikeGame.ts).
 * - counters: a counter attack: the holder hits back at a melee attacker (heroes only after
 *   parrying every arrow; see src/battle/counterAttack.ts). Light weapons and the lance and shield.
 * - cantMoveAndShoot: no attacking after walking in the same turn.
 * - bracedAim: its aiming game is steadier when the holder hasn't walked this turn, and
 *   a lot shakier when they have (BRACED_* in src/config/aimingGame.ts).
 * - arcs: fires over mountains. noDodge: the holder can't dodge.
 * - ammo: what each attack uses up from the quest's supplies, like 1 arrow.
 * - focus: 'spell' or 'miracle': its holder casts that kind at full strength. Without it,
 *   a hero's damage spells and heals are much weaker (see src/config/castingFocus.ts).
 *
 * A new weapon also needs a picture: add it to scripts/draw-weapon-art.mjs.
 *
 * Later a weapon may get a second kind of attack of its own (like a musket's
 * bayonet jab). It would be one more field on its line here, read where the
 * weapon's battle rules are (weaponRules in src/gear/wornGear.ts).
 */
import type { GearInfo } from '../gear/gear'
import { priced } from './economy'

export const WEAPONS = {
  'wooden-club': { name: 'Wooden club', slot: 'weapon', price: priced(500), needs: {}, bonus: { attack: 1 }, counters: true },
  dagger: { name: 'Dagger', slot: 'weapon', price: priced(1_500), needs: { agility: 3 }, bonus: { attack: 2 }, attackStat: 'agility', counters: true },
  'short-sword': { name: 'Short sword', slot: 'weapon', price: priced(2_000), needs: { strength: 3 }, bonus: { attack: 3 }, counters: true },
  // A lance and shield: the shield is what lets its holder parry. The lance only reaches 1 tile, like a sword.
  'lance-and-shield': {
    name: 'Lance and shield',
    slot: 'weapon',
    price: priced(4_000),
    needs: { strength: 3, toughness: 2 },
    bonus: { attack: 3, armor: 1 },
    parries: true,
    counters: true,
  },
  'hunting-bow': {
    name: 'Hunting bow',
    slot: 'weapon',
    price: priced(2_000),
    needs: { agility: 3 },
    bonus: { attack: 3 },
    range: 2,
    ammo: { kind: 'arrows', perAttack: 1 },
  },
  // A musket with a bayonet (the bayonet is only in the picture for now).
  musket: {
    name: 'Musket',
    slot: 'weapon',
    price: priced(6_000),
    needs: { wisdom: 4 },
    bonus: { attack: 6 },
    range: 4,
    // It can move and shoot, but its aim is steadier standing still and a lot shakier after walking (see aimingGame.ts).
    bracedAim: true,
    ammo: { kind: 'gunpowder', perAttack: 1 },
  },
  mortar: {
    name: 'Mortar',
    slot: 'weapon',
    price: priced(10_000),
    needs: { wisdom: 5 },
    bonus: { attack: 7 },
    attackStat: 'wisdom',
    range: 10,
    minRange: 2,
    cantMoveAndShoot: true,
    arcs: true,
    noDodge: true,
    ammo: { kind: 'gunpowder', perAttack: 5 },
  },
  // The magic staff: spells are only at full strength with it in hand (n: "make spells really weak... but make those weapons buff them a lot").
  'oak-staff': { name: 'Oak staff', slot: 'weapon', price: priced(2_000), needs: { intelligence: 3 }, bonus: { spellPower: 3 }, focus: 'spell' },
  // The holy weapon: miracles are only at full strength with it in hand.
  'holy-mace': {
    name: 'Holy mace',
    slot: 'weapon',
    price: priced(3_000),
    needs: { faith: 3, strength: 2 },
    bonus: { attack: 2, miraclePower: 2 },
    focus: 'miracle',
  },
  'great-axe': { name: 'Great axe', slot: 'weapon', price: priced(8_000), needs: { strength: 6 }, bonus: { attack: 7 } },
  // A great hammer: a huge two-handed war hammer (n: "requires a fuck ton of strength... hard to hit
  // with... does a fuck ton of dmg. it can't parry"). First guesses: Strength 10 to hold (starting
  // stats roll 1 to 6, so only a trained-up hero can), +12 attack (the great axe has +7), 20,000
  // copper (5 x 2 silver = 10 silver, the dearest weapon), the 'brutal' strike game (see src/config/strikeGame.ts),
  // and no parrying. It doesn't counter attack either: it isn't a light weapon.
  'great-hammer': {
    name: 'Great hammer',
    slot: 'weapon',
    price: priced(20_000),
    needs: { strength: 10 },
    bonus: { attack: 12 },
    strikeDifficulty: 'brutal',
    cantParry: true,
  },
  // These three used to be secondary weapons, carried to switch to in battle. Now
  // everyone carries one weapon, so they're ordinary weapons (same numbers and prices).
  'parrying-knife': {
    name: 'Parrying knife',
    slot: 'weapon',
    price: priced(1_200),
    needs: { agility: 2 },
    bonus: { attack: 1 },
    attackStat: 'agility',
    parries: true,
    counters: true,
  },
  'throwing-knives': {
    name: 'Throwing knives',
    slot: 'weapon',
    price: priced(1_500),
    needs: { agility: 3 },
    bonus: { attack: 1 },
    attackStat: 'agility',
    range: 2,
  },
  'hand-crossbow': {
    name: 'Hand crossbow',
    slot: 'weapon',
    price: priced(2_000),
    needs: { agility: 2 },
    bonus: { attack: 2 },
    range: 3,
    ammo: { kind: 'arrows', perAttack: 1 },
  },
} satisfies Record<string, GearInfo>
