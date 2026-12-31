/**
 * What an enemy's ability adds to a hit that landed: a rock troll's boulder
 * splashes the target's allies, a necromancer siphons HP, an ice wizard's chill
 * drains MP, and a spider's or drake's bite poisons or slows. The abilities
 * themselves are listed in abilities.ts.
 */
import { blockDamage } from '../statusEffects/barrier'
import { addLog, findUnit, livingUnits, replaceUnit, type Battle } from '../battleState'
import { distance } from '../grid'
import { poisoned } from '../statusEffects/poison'
import { isStructure } from '../board/structures'
import { slowed } from '../statusEffects/slow'
import { withDamageTaken, withHealing } from '../hitPoints'
import { lineForHit } from '../../uniqueHeroes/combat/talents/faeStatuses'
import { hitTakerOf, takesTheHitLine } from '../../uniqueHeroes/combat/guardLinks'
import type { BattleUnit } from '../units'
import { withFallen } from './abilities'

/**
 * What the attacker's ability adds after its hit landed for `damage` (strike in strike.ts calls this).
 * Only splash, siphon, chill, poison and slow add to a hit; the other abilities act instead of hitting.
 */
export const onHit = (battle: Battle, attacker: BattleUnit, target: BattleUnit, damage: number): Battle => {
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
const splash = (battle: Battle, attacker: BattleUnit, target: BattleUnit, damage: number, share: number): Battle => {
  const splashDamage = Math.ceil(damage * share)
  const nextToTarget = livingUnits(battle, target.side).filter((unit) => unit.id !== target.id && distance(unit.tile, target.tile) === 1)
  let result = battle
  for (const meant of nextToTarget) {
    // Penelope takes the splash meant for the ally she guards (see uniqueHeroes/combat/guardLinks.ts).
    const unit = hitTakerOf(result, meant)
    if (unit.id !== meant.id) result = addLog(result, takesTheHitLine(unit, meant))
    const taken = blockDamage(unit, splashDamage)
    result = addLog(replaceUnit(result, withDamageTaken(unit, taken)), lineForHit(unit, taken, `${attacker.name}'s boulder also hits ${unit.name} for ${taken}.`))
  }
  return nextToTarget.length > 0 ? withFallen(battle, result) : battle
}

/** The attacker heals for part of the damage, up to its most HP. */
const siphon = (battle: Battle, attacker: BattleUnit, damage: number, share: number): Battle => {
  // The attacker as it is now in the battle (an earlier part of the hit may have changed it).
  const current = findUnit(battle, attacker.id)!
  const healed = withHealing(current, Math.ceil(damage * share))
  if (healed.hp === current.hp) return battle
  return addLog(replaceUnit(battle, healed), `${attacker.name} siphons ${healed.hp - current.hp} HP.`)
}

/** The target loses some MP, not below 0. */
const chill = (battle: Battle, attacker: BattleUnit, target: BattleUnit, mp: number): Battle => {
  const current = findUnit(battle, target.id)!
  if (current.mp <= 0) return battle
  const chilled = { ...current, mp: Math.max(0, current.mp - mp) }
  return addLog(replaceUnit(battle, chilled), `${attacker.name}'s chill drains ${current.mp - chilled.mp} MP from ${target.name}.`)
}

/** A bite that did damage poisons the target (or starts its poison over). */
const poisonBite = (battle: Battle, target: BattleUnit, damage: number): Battle => {
  const current = findUnit(battle, target.id)!
  if (!canBeAfflicted(current, damage)) return battle
  return addLog(replaceUnit(battle, poisoned(current)), `${target.name} is poisoned!`)
}

/** A frost bite that did damage slows the target (or starts its slow over). */
const frostBite = (battle: Battle, target: BattleUnit, damage: number): Battle => {
  const current = findUnit(battle, target.id)!
  if (!canBeAfflicted(current, damage)) return battle
  return addLog(replaceUnit(battle, slowed(current)), `${target.name} is slowed by the frost!`)
}

/**
 * True if a bite's poison or frost takes hold: the bite did some damage (a Barrier
 * didn't take it all), and the target is still standing and alive (not a cart or a door).
 */
const canBeAfflicted = (target: BattleUnit, damage: number): boolean => {
  return damage > 0 && target.hp > 0 && !isStructure(target)
}
