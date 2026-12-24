/**
 * Weapons config: every weapon the armory sells, with all its numbers.
 * Change a number here and the whole game picks it up.
 *
 * Each line:
 * - name: shown on screen. slot: always 'weapon' (everyone carries just one weapon).
 * - price: in copper (100 copper = 1 bronze, 100 bronze = 1 silver).
 * - needs: the lowest stats to equip it, like { strength: 3 }.
 * - bonus: what it adds: attack, spellPower, miraclePower or armor.
 * - attackStat: the stat its hits use, if not Strength.
 * - range / minRange: how far and how close it can hit, in steps (both 1 if left out).
 * - parries: lets the holder parry hits (the arrow game).
 * - counters: a counter attack: the holder hits back at a melee attacker (heroes only after
 *   parrying every arrow; see src/battle/counterAttack.ts). Light weapons and the lance and shield.
 * - cantMoveAndShoot: no attacking after walking in the same turn.
 * - bracedAim: its aiming game is steadier when the holder hasn't walked this turn, and
 *   a lot shakier when they have (BRACED_* in src/config/aimingGame.ts).
 * - arcs: fires over mountains. noDodge: the holder can't dodge.
 * - ammo: what each attack uses up from the quest's supplies, like 1 arrow.
 *
 * A new weapon also needs a picture: add it to scripts/draw-weapon-art.mjs.
 *
 * Later a weapon may get a second kind of attack of its own (like a musket's
 * bayonet jab). It would be one more field on its line here, read where the
 * weapon's battle rules are (weaponRules in src/gear/wornGear.ts).
 */
import type { GearInfo } from '../gear/gear'

export const WEAPONS = {
  'wooden-club': { name: 'Wooden club', slot: 'weapon', price: 500, needs: {}, bonus: { attack: 1 }, counters: true },
  dagger: { name: 'Dagger', slot: 'weapon', price: 1_500, needs: { agility: 3 }, bonus: { attack: 2 }, attackStat: 'agility', counters: true },
  'short-sword': { name: 'Short sword', slot: 'weapon', price: 2_000, needs: { strength: 3 }, bonus: { attack: 3 }, counters: true },
  // A lance and shield: the shield is what lets its holder parry. The lance only reaches 1 tile, like a sword.
  'lance-and-shield': {
    name: 'Lance and shield',
    slot: 'weapon',
    price: 4_000,
    needs: { strength: 3, toughness: 2 },
    bonus: { attack: 3, armor: 1 },
    parries: true,
    counters: true,
  },
  'hunting-bow': {
    name: 'Hunting bow',
    slot: 'weapon',
    price: 2_000,
    needs: { agility: 3 },
    bonus: { attack: 3 },
    range: 2,
    ammo: { kind: 'arrows', perAttack: 1 },
  },
  // A musket with a bayonet (the bayonet is only in the picture for now).
  musket: {
    name: 'Musket',
    slot: 'weapon',
    price: 6_000,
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
    price: 10_000,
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
  'oak-staff': { name: 'Oak staff', slot: 'weapon', price: 2_000, needs: { intelligence: 3 }, bonus: { spellPower: 3 } },
  'holy-mace': {
    name: 'Holy mace',
    slot: 'weapon',
    price: 3_000,
    needs: { faith: 3, strength: 2 },
    bonus: { attack: 2, miraclePower: 2 },
  },
  'great-axe': { name: 'Great axe', slot: 'weapon', price: 8_000, needs: { strength: 6 }, bonus: { attack: 7 } },
  // These three used to be secondary weapons, carried to switch to in battle. Now
  // everyone carries one weapon, so they're ordinary weapons (same numbers and prices).
  'parrying-knife': {
    name: 'Parrying knife',
    slot: 'weapon',
    price: 1_200,
    needs: { agility: 2 },
    bonus: { attack: 1 },
    attackStat: 'agility',
    parries: true,
    counters: true,
  },
  'throwing-knives': {
    name: 'Throwing knives',
    slot: 'weapon',
    price: 1_500,
    needs: { agility: 3 },
    bonus: { attack: 1 },
    attackStat: 'agility',
    range: 2,
  },
  'hand-crossbow': {
    name: 'Hand crossbow',
    slot: 'weapon',
    price: 2_000,
    needs: { agility: 2 },
    bonus: { attack: 2 },
    range: 3,
    ammo: { kind: 'arrows', perAttack: 1 },
  },
} satisfies Record<string, GearInfo>
