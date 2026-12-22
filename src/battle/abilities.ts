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
 */
import { blockDamage } from './barrier'
import type { SeededDice } from '../core/random'
import { addLog, findUnit, livingUnits, replaceUnit, withResult, type Battle } from './battleState'
import { attackDamage, rollDamage } from './combat'
import { distance } from './grid'
import type { BattleUnit } from './units'

export type EnemyAbility =
  | { kind: 'lifeDrain'; range: number; amount: number }
  | { kind: 'blast'; radius: number }
  | { kind: 'regenerate'; amount: number }
  | { kind: 'splash'; share: number }
  | { kind: 'siphon'; share: number }
  | { kind: 'chill'; mp: number }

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
  }
}

/** The heroes the unit's life drain would reach, if it has one. Empty when none are close enough. */
export function drainTargets(battle: Battle, unit: BattleUnit): BattleUnit[] {
  if (unit.ability?.kind !== 'lifeDrain') return []
  const range = unit.ability.range
  return livingUnits(battle, 'party').filter((hero) => distance(unit.tile, hero.tile) <= range)
}

/** Life drain: every hero in reach loses HP, and the drainer heals by the total, up to its most HP. */
export function drainLife(battle: Battle, unitId: string): Battle {
  const drainer = findUnit(battle, unitId)!
  if (drainer.ability?.kind !== 'lifeDrain') return battle
  const amount = drainer.ability.amount
  let result = battle
  let total = 0
  for (const hero of drainTargets(battle, drainer)) {
    // A Barrier on the hero takes some off (see barrier.ts).
    const taken = Math.min(blockDamage(hero, amount), hero.hp)
    total += taken
    result = replaceUnit(result, { ...hero, hp: hero.hp - taken })
  }
  const healed = { ...drainer, hp: Math.min(drainer.maxHp, drainer.hp + total) }
  result = addLog(replaceUnit(result, healed), `${drainer.name} drains ${total} HP from the heroes around it.`)
  return withFallen(battle, result)
}

/** Blast: every other unit within reach takes the blaster's hit (rolled, halved while shielded), then the blaster falls. */
export function blast(battle: Battle, unitId: string, dice: SeededDice, halved: boolean): Battle {
  const blaster = findUnit(battle, unitId)!
  if (blaster.ability?.kind !== 'blast') return battle
  const radius = blaster.ability.radius
  let result = addLog(replaceUnit(battle, { ...blaster, hp: 0 }), `${blaster.name} blows up!`)
  const caught = battle.units.filter((unit) => unit.id !== blaster.id && unit.hp > 0 && distance(blaster.tile, unit.tile) <= radius)
  for (const unit of caught) {
    const rolled = rollDamage(attackDamage(blaster, unit), blaster, dice)
    const damage = blockDamage(unit, halved && unit.side === 'party' ? Math.ceil(rolled / 2) : rolled)
    result = addLog(replaceUnit(result, { ...unit, hp: Math.max(0, unit.hp - damage) }), `The blast hits ${unit.name} for ${damage}.`)
  }
  return withFallen(battle, result)
}

/** Regenerate: at the start of its turn the unit heals a little, up to its most HP. */
export function regenerate(battle: Battle, unitId: string): Battle {
  const unit = findUnit(battle, unitId)!
  if (unit.ability?.kind !== 'regenerate' || unit.hp >= unit.maxHp || unit.hp <= 0) return battle
  const healed = { ...unit, hp: Math.min(unit.maxHp, unit.hp + unit.ability.amount) }
  return addLog(replaceUnit(battle, healed), `${unit.name} regenerates ${healed.hp - unit.hp} HP.`)
}

/** What the attacker's ability adds after its hit landed for `damage` (strike calls this). */
export function onHit(battle: Battle, attacker: BattleUnit, target: BattleUnit, damage: number): Battle {
  const ability = attacker.ability
  if (!ability) return battle
  if (ability.kind === 'splash') return splash(battle, attacker, target, damage, ability.share)
  if (ability.kind === 'siphon') return siphon(battle, attacker, damage, ability.share)
  if (ability.kind === 'chill') return chill(battle, attacker, target, ability.mp)
  return battle
}

/** The target's allies next to it take part of the damage too. */
function splash(battle: Battle, attacker: BattleUnit, target: BattleUnit, damage: number, share: number): Battle {
  const part = Math.ceil(damage * share)
  const nearby = livingUnits(battle, target.side).filter((unit) => unit.id !== target.id && distance(unit.tile, target.tile) === 1)
  let result = battle
  for (const unit of nearby) {
    const taken = blockDamage(unit, part)
    result = addLog(replaceUnit(result, { ...unit, hp: Math.max(0, unit.hp - taken) }), `${attacker.name}'s boulder also hits ${unit.name} for ${taken}.`)
  }
  return nearby.length > 0 ? withFallen(battle, result) : battle
}

/** The attacker heals for part of the damage, up to its most HP. */
function siphon(battle: Battle, attacker: BattleUnit, damage: number, share: number): Battle {
  const current = findUnit(battle, attacker.id)!
  const healed = { ...current, hp: Math.min(current.maxHp, current.hp + Math.ceil(damage * share)) }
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

/** After an ability hurt several units: say who fell (was standing before, isn't now), then check whether a side has won. */
function withFallen(before: Battle, after: Battle): Battle {
  let result = after
  for (const unit of after.units) {
    const wasStanding = (findUnit(before, unit.id)?.hp ?? 0) > 0
    if (wasStanding && unit.hp <= 0) result = addLog(result, `${unit.name} falls.`)
  }
  return withResult(result)
}

function percent(share: number): string {
  return `${Math.round(share * 100)}%`
}
