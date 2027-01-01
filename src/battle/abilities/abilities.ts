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
 * - pistolAndSword (the Pirate Captain, boarding battles only): each turn it fires its pistol
 *   (a short-range shot) and strikes with its sword, both in the same turn
 *   (see src/battle/boarding/pirateCaptain.ts; the numbers are in src/config/boarding.ts). The player's
 *   default captain has it too, as two actions on your turn, Shoot and Attack (see boarding/captainTurn.ts).
 *
 * The abilities that act on the enemy's own turn (life drain, blast, regenerate)
 * are in this file. What splash, siphon, chill, poison and slow add to a hit is
 * in onHit.ts, and the Info tab's words for each ability in ../descriptions/abilityText.ts.
 *
 * Adding a new ability:
 * 1. Add its shape (its kind and its numbers) to EnemyAbility below, and give it to an
 *    enemy with `ability` in src/config/enemies.ts.
 * 2. Add its words to describeAbility in ../descriptions/abilityText.ts. That switch covers
 *    every kind, so TypeScript stops the build until the new one has its line.
 * 3. Write its rule, in the place for when it happens: something a landed hit adds goes
 *    in onHit (onHit.ts); something done instead of hitting goes in carryOutPlan
 *    (../turns/enemyAction.ts); something at the start of its turn goes beside
 *    regenerateFirst (../turns/enemyPhase.ts). A bigger one gets its own file here,
 *    like warMachine.ts or flameBreath.ts.
 */
import { blockDamage } from '../statusEffects/barrier'
import type { SeededDice } from '../../core/random'
import { addLog, findUnit, livingFighters, replaceUnit, withResult, type Battle } from '../battleState'
import { attackDamage, rollDamage, shieldHalved } from '../attacks/combat'
import { distance } from '../grid'
import { withDamageTaken, withHealing } from '../hitPoints'
import { faeTrickSaves, lineForHit, slipAwayLine } from '../../uniqueHeroes/combat/talents/faeStatuses'
import { hitTakerOf, takesTheHitLines } from '../../uniqueHeroes/combat/guardLinks'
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
  | { kind: 'pistolAndSword'; pistolRange: number; pistolAttack: number }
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

/** The heroes (or troops) the unit's life drain would reach, if it has one. Empty when none are close enough. A cart or door has no life to drain. */
export const drainTargets = (battle: Battle, unit: BattleUnit): BattleUnit[] => {
  if (unit.ability?.kind !== 'lifeDrain') return []
  const range = unit.ability.range
  return livingFighters(battle).filter((hero) => distance(unit.tile, hero.tile) <= range)
}

/** Life drain: every hero in reach loses HP, and the drainer heals by the total, up to its most HP. */
export const drainLife = (battle: Battle, unitId: string): Battle => {
  const drainer = findUnit(battle, unitId)!
  if (drainer.ability?.kind !== 'lifeDrain') return battle
  const amount = drainer.ability.amount
  let result = battle
  let totalDrained = 0
  for (const meant of drainTargets(battle, drainer)) {
    // Penelope takes the drain meant for the ally she guards (see uniqueHeroes/combat/guardLinks.ts).
    const hero = hitTakerOf(result, meant)
    result = addLog(result, ...takesTheHitLines(hero, meant))
    // A Barrier on the hero takes some off (see barrier.ts), and nobody loses more HP than they have.
    const blocked = Math.min(blockDamage(hero, amount), hero.hp)
    // Vairess's Fae trick dodges a drain that would kill her: nothing is drained from her.
    const taken = faeTrickSaves(hero, blocked) ? 0 : blocked
    if (taken !== blocked) result = addLog(result, slipAwayLine(hero))
    totalDrained += taken
    result = replaceUnit(result, withDamageTaken(hero, blocked))
  }
  const healed = withHealing(drainer, totalDrained)
  result = addLog(replaceUnit(result, healed), `${drainer.name} drains ${totalDrained} HP from the heroes around it.`)
  return withFallen(battle, result)
}

/** Blast: every other unit within reach takes the blaster's hit (rolled, halved while shielded), then the blaster falls. */
export const blast = (battle: Battle, unitId: string, dice: SeededDice, halved: boolean): Battle => {
  const blaster = findUnit(battle, unitId)!
  if (blaster.ability?.kind !== 'blast') return battle
  const radius = blaster.ability.radius
  let result = addLog(replaceUnit(battle, { ...blaster, hp: 0 }), `${blaster.name} blows up!`)
  // Everyone else close enough, on either side, in the order they're listed. Each gets their own damage roll.
  const caught = battle.units.filter((unit) => unit.id !== blaster.id && unit.hp > 0 && distance(blaster.tile, unit.tile) <= radius)
  for (const meant of caught) {
    // Penelope takes the share meant for the ally she guards, on top of her own (see uniqueHeroes/combat/guardLinks.ts).
    const unit = hitTakerOf(result, meant)
    result = addLog(result, ...takesTheHitLines(unit, meant))
    const damage = blastDamage(blaster, unit, dice, halved)
    result = addLog(replaceUnit(result, withDamageTaken(unit, damage)), lineForHit(unit, damage, `The blast hits ${unit.name} for ${damage}.`))
  }
  return withFallen(battle, result)
}

/** One unit's share of a blast: the blaster's hit, rolled, halved for the party while shielded, then less any Barrier. */
const blastDamage = (blaster: BattleUnit, unit: BattleUnit, dice: SeededDice, halved: boolean): number => {
  const rolled = rollDamage(attackDamage(blaster, unit), blaster, dice)
  return blockDamage(unit, shieldHalved(rolled, halved && unit.side === 'party'))
}

/** Regenerate: at the start of its turn the unit heals a little, up to its most HP. */
export const regenerate = (battle: Battle, unitId: string): Battle => {
  const unit = findUnit(battle, unitId)!
  if (unit.ability?.kind !== 'regenerate' || unit.hp >= unit.maxHp || unit.hp <= 0) return battle
  const healed = withHealing(unit, unit.ability.amount)
  return addLog(replaceUnit(battle, healed), `${unit.name} regenerates ${healed.hp - unit.hp} HP.`)
}

/** After an ability hurt several units: say who fell (was standing before, isn't now), then check whether a side has won. */
export const withFallen = (before: Battle, after: Battle): Battle => {
  let result = after
  for (const unit of after.units) {
    const wasStanding = (findUnit(before, unit.id)?.hp ?? 0) > 0
    if (wasStanding && unit.hp <= 0) result = addLog(result, `${unit.name} falls.`)
  }
  return withResult(result)
}
