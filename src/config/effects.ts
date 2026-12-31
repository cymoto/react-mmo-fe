/**
 * Effects config: the little animations that fly or flash in a fight card
 * (an arrow flying to its target, a Fireball bursting, a Heal glowing).
 * Change a number here and the fight cards pick it up.
 *
 * Each effect is a sprite sheet: one row of frames, drawn by
 * scripts/sprites/effects/<id>.mjs into public/art/sprites/effects/<id>.png
 * (a hand-drawn public/art/sprites/custom/effects/<id>.png wins over it).
 *
 * How an effect moves (`motion`):
 * - travel: flies from the one acting (left) to each target (right).
 * - return: flies the other way, from each target back to the one acting (a life drain).
 * - beam: stretched across from the one acting to each target at once (lightning).
 * - land: plays on each target (a slash, a Heal glow).
 * - self: plays on the one acting (a powder keg blowing up).
 *
 * `ms` is how long it takes at normal speed: the flight for travel, return
 * and beam; the whole animation for land and self. The fight speed setting
 * stretches or shrinks it. Every effect starts at the top of the attacker's
 * jump (350 ms in) and must be over before the card closes (1400 ms).
 *
 * - launch: a second effect played at the one acting as it leaves (a musket's muzzle flash).
 * - burst: a second effect played on each target it reaches (a Fireball's explosion).
 *   A dodged target gets no burst: the shot flies past it.
 * - arc: true for things lobbed high (a mortar shell, a troll's boulder).
 */

import type { FaeTalentId } from './faeTalents'

/** Every effect, in the order the sprite sheets list them. */
export const EFFECT_IDS = [
  'arrow',
  'crossbow-bolt',
  'bullet',
  'muzzle-flash',
  'mortar-shell',
  'throwing-knife',
  'rock',
  'firebolt',
  'fireball',
  'fireball-burst',
  'lightning',
  'ice',
  'heal',
  'barrier',
  'haste',
  'revive',
  'determination',
  'dark-orb',
  'holy-flash',
  'slash',
  'blast',
  'flame-bite',
  'frost-bite',
  'venom-bite',
  // Dr Warmachine's: a cannonball from its turret, and the jet of its flamethrower.
  'cannon-shell',
  'flame-jet',
  // The dragon boss (Naeruhn): its claws and its flame breath.
  'claw-swipe',
  'flame-breath',
  // The great hammer slamming down: a crack in the ground and a burst of dust.
  'hammer-impact',
  // Vairess's Fae talents (see FAE_TALENT_EFFECTS below): a dust cloud, a shield bubble, a pop out and in, a shimmer.
  'fairydust',
  'sparkleshield',
  'blink',
  'faeTrick',
] as const

export type EffectId = (typeof EFFECT_IDS)[number]

export type EffectMotion = 'travel' | 'return' | 'beam' | 'land' | 'self'

export interface EffectStyle {
  motion: EffectMotion
  ms: number
  launch?: EffectId
  burst?: EffectId
  arc?: boolean
}

export const EFFECTS: Record<EffectId, EffectStyle> = {
  // Shots: they fly.
  arrow: { motion: 'travel', ms: 300 },
  'crossbow-bolt': { motion: 'travel', ms: 240 },
  bullet: { motion: 'travel', ms: 120, launch: 'muzzle-flash' },
  'mortar-shell': { motion: 'travel', ms: 550, burst: 'blast', arc: true },
  'throwing-knife': { motion: 'travel', ms: 280 },
  rock: { motion: 'travel', ms: 450, arc: true },
  // Spells that fly.
  firebolt: { motion: 'travel', ms: 350 },
  fireball: { motion: 'travel', ms: 420, burst: 'fireball-burst' },
  lightning: { motion: 'beam', ms: 300 },
  ice: { motion: 'travel', ms: 350 },
  'dark-orb': { motion: 'travel', ms: 450 },
  // Things that play on the spot.
  'muzzle-flash': { motion: 'land', ms: 150 },
  'fireball-burst': { motion: 'land', ms: 400 },
  heal: { motion: 'land', ms: 700 },
  barrier: { motion: 'land', ms: 700 },
  haste: { motion: 'land', ms: 600 },
  revive: { motion: 'land', ms: 800 },
  // A little speech bubble with "..." over the ally: they're gathering themselves.
  determination: { motion: 'land', ms: 800 },
  'holy-flash': { motion: 'land', ms: 400 },
  slash: { motion: 'land', ms: 250 },
  blast: { motion: 'self', ms: 450 },
  // The drakes' bites, played on the one bitten: a burst of fire, of frost, or of green venom.
  'flame-bite': { motion: 'land', ms: 400 },
  'frost-bite': { motion: 'land', ms: 400 },
  'venom-bite': { motion: 'land', ms: 400 },
  // Dr Warmachine: a heavy cannonball that flies fast with a muzzle flash and bursts where it lands,
  // and a roaring jet of fire stretched out to everyone it burns. Times are guesses.
  'cannon-shell': { motion: 'travel', ms: 200, launch: 'muzzle-flash', burst: 'blast' },
  'flame-jet': { motion: 'beam', ms: 450 },
  // The dragon boss: a claw rake on the hero, and a stream of fire stretched across to each hero it burns.
  'claw-swipe': { motion: 'land', ms: 300 },
  'flame-breath': { motion: 'beam', ms: 450, burst: 'fireball-burst' },
  // The great hammer's smash landing on the target: a flash, a crack and dust thrown up. A guess.
  // It plays at the moment the hammer lands (src/config/hammerSmash.ts), not at the jump top.
  'hammer-impact': { motion: 'land', ms: 450 },
  // Vairess's Fae talents. Times are guesses. Fairydust falls on each enemy she dusts; the other
  // three play on her: the shield bubble, the pop out and back in, and the shimmer (Fae trick's
  // shimmer plays again when it turns a lethal hit into a dodge).
  fairydust: { motion: 'land', ms: 700 },
  sparkleshield: { motion: 'self', ms: 700 },
  blink: { motion: 'self', ms: 600 },
  faeTrick: { motion: 'self', ms: 800 },
}

/** While an effect flies (or a beam crackles), each of its frames shows this long, looping. */
export const FLYING_FRAME_MS = 80

/** How much further than the target a dodged shot flies, as a share of the way there, before it fades out. */
export const DODGE_OVERSHOOT = 0.45

/** How high a lobbed shot (arc) goes, as a share of how far it flies. */
export const ARC_HEIGHT = 0.35

/** The shot each hero weapon fires. A weapon not listed here (swords, axes, staffs...) slashes. */
export const WEAPON_EFFECTS: Partial<Record<string, EffectId>> = {
  'hunting-bow': 'arrow',
  'hand-crossbow': 'crossbow-bolt',
  musket: 'bullet',
  mortar: 'mortar-shell',
  'throwing-knives': 'throwing-knife',
  // Not a shot: the great hammer's smash lands with a crack and a burst of dust.
  'great-hammer': 'hammer-impact',
}

/** The attack of each enemy kind that doesn't just slash (see src/config/enemies.ts for the kinds). */
export const ENEMY_ATTACK_EFFECTS: Partial<Record<string, EffectId>> = {
  skeleton_archer: 'arrow',
  skeleton_rifleman: 'bullet',
  rock_troll: 'rock',
  ice_wizard: 'ice',
  necromancer: 'dark-orb',
  bone_priest: 'holy-flash',
  skeleton_mortarman: 'mortar-shell',
  troll_mortarman: 'mortar-shell',
  bandit_archer: 'arrow',
  bandit_musketeer: 'bullet',
  // Automatons shoot the same bows, muskets and mortars as the skeletons.
  automaton_archer: 'arrow',
  automaton_rifleman: 'bullet',
  automaton_mortarman: 'mortar-shell',
  // The drakes bite (see the drakes in src/config/enemies.ts).
  fire_drake: 'flame-bite',
  ice_drake: 'frost-bite',
  poison_drake: 'venom-bite',
  // Dr Warmachine's turret cannon (its flamethrower is in ABILITY_EFFECTS).
  dr_warmachine: 'cannon-shell',
  // Naeruhn, the dragon boss, rakes with its claws (its boss unit's kind is 'dragon', see BOSS_PICTURES).
  dragon: 'claw-swipe',
  // The Lich of Ehramast throws dark magic, like the necromancer (its boss unit's kind is 'lich').
  lich: 'dark-orb',
}

/** What every attack without its own effect shows. */
export const DEFAULT_ATTACK_EFFECT: EffectId = 'slash'

/**
 * An effect as one action uses it. `motion` changes how it moves for this
 * action only (a drain's orb flies back to the drainer; Ice Wall's shards
 * land instead of flying). Left out, it moves the way EFFECTS says.
 */
export interface EffectUse {
  effect: EffectId
  motion?: EffectMotion
}

/** The effect of each spell and miracle, by id (see src/config/spells.ts and miracles.ts). */
export const SPELL_EFFECTS: Record<string, EffectUse> = {
  firebolt: { effect: 'firebolt' },
  fireball: { effect: 'fireball' },
  'lightning-bolt': { effect: 'lightning' },
  haste: { effect: 'haste' },
  // Ice Wall raises ice on a tile; if it ever shows a card, shards land there.
  'ice-wall': { effect: 'ice', motion: 'land' },
  heal: { effect: 'heal' },
  // Greater Heal uses Heal's sparkle (no sprite of its own yet).
  'greater-heal': { effect: 'heal' },
  barrier: { effect: 'barrier' },
  revive: { effect: 'revive' },
  determination: { effect: 'determination' },
}

/**
 * The effect each of Vairess's Fae talents plays, by talent id (src/config/faeTalents.ts). Each
 * sheet has the talent's own id, so the talents' rules can play `FAE_TALENT_EFFECTS[talent]`.
 */
export const FAE_TALENT_EFFECTS: Record<FaeTalentId, EffectUse> = {
  fairydust: { effect: 'fairydust' },
  sparkleshield: { effect: 'sparkleshield' },
  blink: { effect: 'blink' },
  faeTrick: { effect: 'faeTrick' },
}

/** The effect of each enemy ability's scene, by the scene's action words (see src/battle/enemyPhase.ts). */
export const ABILITY_EFFECTS: Record<string, EffectUse> = {
  'drains life': { effect: 'dark-orb', motion: 'return' },
  'blows up': { effect: 'blast' },
  regenerates: { effect: 'heal' },
  // Dr Warmachine's flamethrower (FLAME_ACTION in src/battle/warMachine.ts).
  'sprays flame': { effect: 'flame-jet' },
  // The dragon's flame breath (BREATH_ACTION in src/battle/enemyPhase.ts).
  'breathes fire': { effect: 'flame-breath' },
}
