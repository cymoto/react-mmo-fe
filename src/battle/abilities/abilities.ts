/**
 * Enemy abilities: what makes a special enemy special. Plain enemies (like a
 * skeleton) have none. Which enemy has which ability, and its numbers, are
 * in src/config/enemies.ts.
 *
 * - lifeDrain (the wraith): instead of attacking, takes HP from every hero
 *   within a few squares and heals itself by the total.
 * - blast (the powder keg): instead of attacking, blows up, hitting every
 *   unit next to it (its own side too), and falls.
 * - regenerate (the bog slime): heals a little at the start of each of its turns.
 * - splash (the rock troll's boulder): a hit also lands, for part of the
 *   damage, on the target's allies next to it.
 * - siphon (the necromancer): heals itself for part of the damage it does.
 * - chill (the ice wizard): a hit also drains MP from the target.
 * - poison (the giant spider, the poison drake): a hit also poisons the target for a few turns
 *   (see poison.ts; the numbers are in src/config/combat.ts).
 * - slow (the ice drake's frost bite): a hit also cuts how far the target
 *   walks on its next turn (see slow.ts; the numbers are in src/config/combat.ts).
 * - warMachine (Dr Warmachine, the steam-train boss): attacks several times a
 *   turn, with its long gun, or with its flamethrower when a hero is right
 *   next to it (see warMachine.ts).
 * - flameBreath (Naeruhn, the dragon boss): instead of clawing, breathes fire
 *   over the square next to it (see flameBreath.ts; the numbers are in src/config/dragon.ts).
 * - summon (the Lich of Ehramast): on each of its turns, raises thralls on the
 *   open tiles around it, as well as attacking (see summon.ts; the numbers are in src/config/lich.ts).
 */
import { blockDamage } from '../statusEffects/barrier'
import type { SeededDice } from '../../core/random'
import { addLog, findUnit, livingFighters, livingUnits, replaceUnit, withResult, type Battle } from '../battleState'
import { attackDamage, rollDamage } from '../attacks/combat'
import { distance } from '../grid'
import { poisoned } from '../statusEffects/poison'
import { isStructure } from '../board/structures'
import { POISON_HP_SHARE, POISON_TURNS, SLOW_MOVE_CUT } from '../../config/combat'
import { slowed } from '../statusEffects/slow'
import { FLAME_BREATH_MIN_TARGETS } from '../../config/dragon'
import { withDamageTaken, withHealing } from '../hitPoints'
import type { BattleUnit } from '../units'

export type EnemyAbility =
  | { kind: 'lifeDrain'; range: number; amount: number }
  | { kind: 'blast'; radius: number }
  | { kind: 'regenerate'; amount: number }
  | { kind: 'splash'; share: number }
  | { kind: 'siphon'; share: number }
  | { kind: 'chill'; mp: number }
  | { kind: 'poison' }
  | { kind: 'slow' }
  | { kind: 'warMachine'; shots: number }
  | { kind: 'flameBreath'; size: number }
  | SummonAbility

/**
 * The lich's summon: each of its turns it raises `perTurn` enemies of kind `summons` (thralls)
 * on open tiles up to `reach` steps away, while fewer than `maxLiving` of them stand.
 * `challengeRating` is the quest's CR, so the risen are as tough as the rest of the fight
 * (bossUnit in enemies/enemyUnits.ts sets it; left out, CR 1).
 */
export interface SummonAbility {
  kind: 'summon'
  summons: string
  perTurn: number
  maxLiving: number
  reach: number
  challengeRating?: number
}

/** A line for the Info tab, like "Life drain: instead of attacking, takes 2 HP from...". */
export function describeAbility(ability: EnemyAbility): string {
  switch (ability.kind) {
    case 'lifeDrain':
      return `Life drain: instead of attacking, takes ${ability.amount} HP from every hero within ${ability.range} squares and heals itself by the total`
    case 'blast':
      return `Blast: instead of attacking, blows up, hitting every unit within ${ability.radius} square (its allies too), and falls`
    case 'regenerate':
      return `Regenerates: heals ${ability.amount} HP at the start of each of its turns`
    case 'splash':
      return `Boulder: a hit also lands on the target's allies next to it, for ${percent(ability.share)} of the damage`
    case 'siphon':
      return `Siphon: heals itself for ${percent(ability.share)} of the damage it does`
    case 'chill':
      return `Chill: each hit also drains ${ability.mp} MP from the target`
    case 'warMachine':
      return `War machine: attacks ${ability.shots} times each turn: its long gun, or, with a hero right next to it, a flamethrower that burns every hero next to it (fire from its spell power, can't be dodged)`
    case 'poison':
      return `Poison: a hit also poisons the target, who loses ${percent(POISON_HP_SHARE)} of their most HP at the start of each of their turns for ${POISON_TURNS} turns (a new bite starts it over; it doesn't stack)`
    case 'slow':
      return `Frost bite: a hit also slows the target, who walks ${SLOW_MOVE_CUT} fewer tiles on their next turn`
    case 'summon':
      return `Raise the dead: on each of its turns, raises ${ability.perTurn} ${plural(ability.summons, ability.perTurn)} on open tiles next to it (or up to ${ability.reach} tiles away), until ${ability.maxLiving} of its ${plural(ability.summons, 2)} are standing. A new ${ability.summons} acts from the next enemy turn`
    case 'flameBreath':
      return `Flame breath: when it can catch ${FLAME_BREATH_MIN_TARGETS} or more heroes, breathes fire over the ${ability.size} x ${ability.size} square next to it instead of clawing, burning every hero there (magic, can't be dodged)`
  }
}

/** The heroes (or troops) the unit's life drain would reach, if it has one. Empty when none are close enough. A cart or door has no life to drain. */
export function drainTargets(battle: Battle, unit: BattleUnit): BattleUnit[] {
  if (unit.ability?.kind !== 'lifeDrain') return []
  const range = unit.ability.range
  return livingFighters(battle).filter((hero) => distance(unit.tile, hero.tile) <= range)
}

/** Life drain: every hero in reach loses HP, and the drainer heals by the total, up to its most HP. */
export function drainLife(battle: Battle, unitId: string): Battle {
  const drainer = findUnit(battle, unitId)!
  if (drainer.ability?.kind !== 'lifeDrain') return battle
  const amount = drainer.ability.amount
  let result = battle
  let totalDrained = 0
  for (const hero of drainTargets(battle, drainer)) {
    // A Barrier on the hero takes some off (see barrier.ts), and nobody loses more HP than they have.
    const taken = Math.min(blockDamage(hero, amount), hero.hp)
    totalDrained += taken
    result = replaceUnit(result, withDamageTaken(hero, taken))
  }
  const healed = withHealing(drainer, totalDrained)
  result = addLog(replaceUnit(result, healed), `${drainer.name} drains ${totalDrained} HP from the heroes around it.`)
  return withFallen(battle, result)
}

/** Blast: every other unit within reach takes the blaster's hit (rolled, halved while shielded), then the blaster falls. */
export function blast(battle: Battle, unitId: string, dice: SeededDice, halved: boolean): Battle {
  const blaster = findUnit(battle, unitId)!
  if (blaster.ability?.kind !== 'blast') return battle
  const radius = blaster.ability.radius
  let result = addLog(replaceUnit(battle, { ...blaster, hp: 0 }), `${blaster.name} blows up!`)
  // Everyone else close enough, on either side, in the order they're listed. Each gets their own damage roll.
  const caught = battle.units.filter((unit) => unit.id !== blaster.id && unit.hp > 0 && distance(blaster.tile, unit.tile) <= radius)
  for (const unit of caught) {
    const damage = blastDamage(blaster, unit, dice, halved)
    result = addLog(replaceUnit(result, withDamageTaken(unit, damage)), `The blast hits ${unit.name} for ${damage}.`)
  }
  return withFallen(battle, result)
}

/** One unit's share of a blast: the blaster's hit, rolled, halved for the party while shielded, then less any Barrier. */
function blastDamage(blaster: BattleUnit, unit: BattleUnit, dice: SeededDice, halved: boolean): number {
  const rolled = rollDamage(attackDamage(blaster, unit), blaster, dice)
  return blockDamage(unit, halved && unit.side === 'party' ? Math.ceil(rolled / 2) : rolled)
}

/** Regenerate: at the start of its turn the unit heals a little, up to its most HP. */
export function regenerate(battle: Battle, unitId: string): Battle {
  const unit = findUnit(battle, unitId)!
  if (unit.ability?.kind !== 'regenerate' || unit.hp >= unit.maxHp || unit.hp <= 0) return battle
  const healed = withHealing(unit, unit.ability.amount)
  return addLog(replaceUnit(battle, healed), `${unit.name} regenerates ${healed.hp - unit.hp} HP.`)
}

/**
 * What the attacker's ability adds after its hit landed for `damage` (strike in strike.ts calls this).
 * Only splash, siphon, chill, poison and slow add to a hit; the other abilities act instead of hitting.
 */
export function onHit(battle: Battle, attacker: BattleUnit, target: BattleUnit, damage: number): Battle {
  const ability = attacker.ability
  if (!ability) return battle
  if (ability.kind === 'splash') return splash(battle, attacker, target, damage, ability.share)
  if (ability.kind === 'siphon') return siphon(battle, attacker, damage, ability.share)
  if (ability.kind === 'chill') return chill(battle, attacker, target, ability.mp)
  if (ability.kind === 'poison') return poisonBite(battle, target, damage)
  if (ability.kind === 'slow') return frostBite(battle, target, damage)
  return battle
}

/** The target's allies next to it take part of the damage too. */
function splash(battle: Battle, attacker: BattleUnit, target: BattleUnit, damage: number, share: number): Battle {
  const splashDamage = Math.ceil(damage * share)
  const nextToTarget = livingUnits(battle, target.side).filter((unit) => unit.id !== target.id && distance(unit.tile, target.tile) === 1)
  let result = battle
  for (const unit of nextToTarget) {
    const taken = blockDamage(unit, splashDamage)
    result = addLog(replaceUnit(result, withDamageTaken(unit, taken)), `${attacker.name}'s boulder also hits ${unit.name} for ${taken}.`)
  }
  return nextToTarget.length > 0 ? withFallen(battle, result) : battle
}

/** The attacker heals for part of the damage, up to its most HP. */
function siphon(battle: Battle, attacker: BattleUnit, damage: number, share: number): Battle {
  // The attacker as it is now in the battle (an earlier part of the hit may have changed it).
  const current = findUnit(battle, attacker.id)!
  const healed = withHealing(current, Math.ceil(damage * share))
  if (healed.hp === current.hp) return battle
  return addLog(replaceUnit(battle, healed), `${attacker.name} siphons ${healed.hp - current.hp} HP.`)
}

/** The target loses some MP, not below 0. */
function chill(battle: Battle, attacker: BattleUnit, target: BattleUnit, mp: number): Battle {
  const current = findUnit(battle, target.id)!
  if (current.mp <= 0) return battle
  const chilled = { ...current, mp: Math.max(0, current.mp - mp) }
  return addLog(replaceUnit(battle, chilled), `${attacker.name}'s chill drains ${current.mp - chilled.mp} MP from ${target.name}.`)
}

/** A bite that did damage poisons the target (or starts its poison over). */
function poisonBite(battle: Battle, target: BattleUnit, damage: number): Battle {
  const current = findUnit(battle, target.id)!
  if (!canBeAfflicted(current, damage)) return battle
  return addLog(replaceUnit(battle, poisoned(current)), `${target.name} is poisoned!`)
}

/** A frost bite that did damage slows the target (or starts its slow over). */
function frostBite(battle: Battle, target: BattleUnit, damage: number): Battle {
  const current = findUnit(battle, target.id)!
  if (!canBeAfflicted(current, damage)) return battle
  return addLog(replaceUnit(battle, slowed(current)), `${target.name} is slowed by the frost!`)
}

/**
 * True if a bite's poison or frost takes hold: the bite did some damage (a Barrier
 * didn't take it all), and the target is still standing and alive (not a cart or a door).
 */
function canBeAfflicted(target: BattleUnit, damage: number): boolean {
  return damage > 0 && target.hp > 0 && !isStructure(target)
}

/** After an ability hurt several units: say who fell (was standing before, isn't now), then check whether a side has won. */
export function withFallen(before: Battle, after: Battle): Battle {
  let result = after
  for (const unit of after.units) {
    const wasStanding = (findUnit(before, unit.id)?.hp ?? 0) > 0
    if (wasStanding && unit.hp <= 0) result = addLog(result, `${unit.name} falls.`)
  }
  return withResult(result)
}

/** "thrall" for 1, "thralls" for any other count. */
function plural(word: string, count: number): string {
  return count === 1 ? word : `${word}s`
}

/** 0.5 -> "50%". */
function percent(share: number): string {
  return `${Math.round(share * 100)}%`
}
