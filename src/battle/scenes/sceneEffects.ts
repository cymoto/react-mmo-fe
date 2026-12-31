/**
 * Scene effects: which little animation a fight scene shows, and when.
 *
 * A fight card (src/ui/battle/FightCard.tsx) plays one scene: the one acting
 * jumps in on the left and everyone affected stands on the right. This file
 * decides what flies or flashes between them: an arrow from a bow, a bullet
 * and muzzle flash from a musket, a Fireball that bursts, a Heal that glows,
 * a slash for a sword. The screen then just plays the plan.
 *
 * It's worked out from the scene's action words ("attacks", "casts Fireball",
 * "drains life") and the one acting (its weapon, its enemy kind). All the
 * choices and times are in src/config/effects.ts.
 *
 * Pure: no React, no timers. Times are milliseconds at normal fight speed,
 * counted from when the card opens; the screen scales them by the speed setting.
 */
import {
  ABILITY_EFFECTS,
  DEFAULT_ATTACK_EFFECT,
  EFFECTS,
  ENEMY_ATTACK_EFFECTS,
  SPELL_EFFECTS,
  WEAPON_EFFECTS,
  type EffectId,
  type EffectMotion,
  type EffectUse,
} from '../../config/effects'
import { CAST_ACTION_PREFIX, isSelfOnly, type FightScene } from './scenes'
import { SPELL_IDS, SPELLS } from '../magic/spells'
import { baseIdOf } from '../../gear/gearTiers'
import { talentEffectUse } from '../../uniqueHeroes/combat/talents/talentEffects'

export type { EffectId, EffectMotion }

/** The little the planner needs to know about the one acting (a BattleUnit has all of it). */
export interface EffectActor {
  /** The weapon in a hero's hand, or null (enemies hold none here). */
  weapon: string | null
  /** "adventurer", "boss", or the enemy kind like "skeleton_archer". */
  kind: string
  /** How far its normal attack reaches. */
  attackRange: number
}

/** One unit the effect goes to. A dodged one is flown past, with no burst. */
export interface EffectTarget {
  unitId: string
  dodged: boolean
  /** True when the dodge was Vairess's Fae trick: a sparkle plays on her (see effectPlays.ts). Left out otherwise. */
  slippedAway?: boolean
}

/** Everything the screen needs to play a scene's effect. */
export interface EffectPlan {
  /** The main sprite sheet (public/art/sprites/effects/<effect>.png). */
  effect: EffectId
  motion: EffectMotion
  /** True when it's lobbed high instead of flying straight. */
  arc: boolean
  /** Played at the one acting as the effect leaves (a muzzle flash), or null. */
  launch: EffectId | null
  /** Played on each target the effect reaches, unless it dodged, or null. */
  burst: EffectId | null
  targets: EffectTarget[]
  /** When it leaves (or appears): the top of the attacker's jump. */
  startMs: number
  /** How long it flies; 0 for effects that play on the spot. */
  travelMs: number
  /** When it reaches the targets (and the burst starts). */
  arriveMs: number
  /** How long the burst plays; 0 with no burst. */
  burstMs: number
  /** When everything is over. */
  endMs: number
}

/** The effect for a scene, or null when it's an action this file doesn't know (nothing is shown). */
export const planSceneEffect = (scene: Pick<FightScene, 'action' | 'actorId' | 'results'>, actor: EffectActor, jumpAtMs: number): EffectPlan | null => {
  const choice = chooseEffect(scene.action, actor)
  if (!choice) return null
  const targets = scene.results.map((result) => ({ unitId: result.unitId, dodged: result.change === 'dodge', ...(result.slippedAway ? { slippedAway: true } : {}) }))
  // Cast on yourself (a Heal, a Barrier): the card shows only the caster, so the effect plays over them, with nothing flying.
  if (isSelfOnly(scene)) return { ...timed(choice.effect, 'self', targets, jumpAtMs), launch: null }
  return timed(choice.effect, choice.motion, targets, jumpAtMs)
}

// ---------------------------------------------------------------------------
// Which effect
// ---------------------------------------------------------------------------

interface EffectChoice {
  effect: EffectId
  motion: EffectMotion
}

/** Picks the effect from the action words: a normal attack, a spell, Vairess's Fae talents, or an enemy ability. */
const chooseEffect = (action: string, actor: EffectActor): EffectChoice | null => {
  if (action === 'attacks') return choiceOf({ effect: attackEffect(actor) })
  const use = spellUse(action) ?? talentEffectUse(action) ?? ABILITY_EFFECTS[action]
  return use ? choiceOf(use) : null
}

/** An effect moving the way this use says, or else the way it usually does (see EFFECTS in the config). */
const choiceOf = (use: EffectUse): EffectChoice => {
  return { effect: use.effect, motion: use.motion ?? EFFECTS[use.effect].motion }
}

/** A normal attack: the hero's weapon's shot, or the enemy kind's attack, or a slash. */
const attackEffect = (actor: EffectActor): EffectId => {
  // A tiered weapon ("hunting-bow@gold") fires the same shot as its plain one.
  const byWeapon = actor.weapon ? WEAPON_EFFECTS[baseIdOf(actor.weapon)] : undefined
  return byWeapon ?? ENEMY_ATTACK_EFFECTS[actor.kind] ?? DEFAULT_ATTACK_EFFECT
}

/** "casts Fireball" -> the Fireball effect, found by the spell's name. Undefined for anything else. */
const spellUse = (action: string): EffectUse | undefined => {
  if (!action.startsWith(CAST_ACTION_PREFIX)) return undefined
  const name = action.slice(CAST_ACTION_PREFIX.length)
  const id = SPELL_IDS.find((spell) => SPELLS[spell].name === name)
  return id ? SPELL_EFFECTS[id] : undefined
}

// ---------------------------------------------------------------------------
// When
// ---------------------------------------------------------------------------

/** Effects that fly from one place to another; the rest play on the spot. */
const MOVING: EffectMotion[] = ['travel', 'return', 'beam']

/** The plan with its times: it starts at the jump top, flies (or plays), then bursts. */
const timed = (effect: EffectId, motion: EffectMotion, targets: EffectTarget[], startMs: number): EffectPlan => {
  const style = EFFECTS[effect]
  const moving = MOVING.includes(motion)
  const travelMs = moving ? style.ms : 0
  const burst = style.burst ?? null
  const burstMs = burst ? EFFECTS[burst].ms : 0
  const arriveMs = startMs + travelMs
  const endMs = moving ? arriveMs + burstMs : startMs + style.ms
  return { effect, motion, arc: style.arc ?? false, launch: style.launch ?? null, burst, targets, startMs, travelMs, arriveMs, burstMs, endMs }
}
