/**
 * Potions: in a boarding battle every rifleman, on both sides, carries
 * POTIONS_PER_RIFLEMAN potions (n: 2), and can use one instead of fighting to
 * heal the unit right next to them by POTION_HEAL (numbers in src/config/boarding.ts).
 *
 * - On your turn it's the "Use potion" command (usePotion): it heals one hurt ally
 *   next to the rifleman, uses up one potion and the rifleman's turn, like an attack.
 * - On the enemy turn a pirate rifleman uses one (enemyUsesPotion) when an ally next to
 *   it is down to AI_POTION_HP_SHARE of its HP, instead of walking and shooting.
 *
 * A potion never goes on the rifleman itself ("the unit next to them"), on an enemy,
 * on a cart or door, or on someone who isn't hurt. Pure: no dice are needed.
 */
import { AI_POTION_HP_SHARE, POTION_HEAL, POTION_RANGE } from '../../config/boarding'
import type { SeededDice } from '../../core/random'
import { addLog, findUnit, replaceUnit, type Battle } from '../battleState'
import { isStructure } from '../board/structures'
import { distance } from '../grid'
import { isHurtButStanding, withHealing } from '../hitPoints'
import { withChangesScene } from '../scenes/scenes'
import { done, readyAdventurer } from '../turns/actingUnit'
import { endTurnIfEveryoneActed } from '../turns/endTurn'
import type { BattleUnit } from '../units'

/** The words on the fight card and in the log: "Rifleman 1 uses a potion". */
export const POTION_ACTION = 'uses a potion'

/** How many potions the unit still has (none if it never had any). */
export function potionsLeft(unit: BattleUnit): number {
  return unit.potions ?? 0
}

/** The allies this unit could use a potion on now: hurt, standing, right next to it (never itself). None without a potion. */
export function potionTargets(battle: Battle, unit: BattleUnit): BattleUnit[] {
  if (potionsLeft(unit) <= 0 || unit.hp <= 0) return []
  return battle.units.filter((other) => isPotionTarget(unit, other))
}

/** True if `other` is a hurt ally (not a cart or door) within POTION_RANGE of the unit, and not the unit itself. */
function isPotionTarget(unit: BattleUnit, other: BattleUnit): boolean {
  const beside = distance(unit.tile, other.tile) <= POTION_RANGE
  return other.id !== unit.id && other.side === unit.side && !isStructure(other) && isHurtButStanding(other) && beside
}

/**
 * Your turn: the rifleman uses a potion on the ally. Refused (the same battle back) when the
 * rifleman can't act, or the ally isn't one of its potion targets. Ends your turn if everyone has acted.
 */
export function usePotion(battle: Battle, unitId: string, targetId: string, dice: SeededDice): Battle {
  const unit = readyAdventurer(battle, unitId)
  const target = findUnit(battle, targetId)
  if (!unit || !target || !potionTargets(battle, unit).includes(target)) return battle
  const healed = givePotion(replaceUnit(battle, done(unit)), unit.id, target.id)
  return endTurnIfEveryoneActed(healed, dice)
}

/**
 * The enemy turn: the pirate rifleman heals the most hurt ally next to it, if one is down to
 * AI_POTION_HP_SHARE of its HP or less. Otherwise (or with no potion) the same battle comes back,
 * and it walks and shoots as usual.
 */
export function enemyUsesPotion(battle: Battle, unitId: string): Battle {
  const unit = findUnit(battle, unitId)
  const target = unit && badlyHurtFirst(potionTargets(battle, unit))[0]
  if (!unit || !target) return battle
  return givePotion(replaceUnit(battle, { ...unit, moved: true, acted: true }), unit.id, target.id)
}

/** The potion targets down to AI_POTION_HP_SHARE of their HP or less, the most hurt (by share of HP) first. */
function badlyHurtFirst(targets: BattleUnit[]): BattleUnit[] {
  const share = (unit: BattleUnit) => unit.hp / unit.maxHp
  return targets.filter((unit) => share(unit) <= AI_POTION_HP_SHARE).sort((a, b) => share(a) - share(b))
}

/** One potion from the giver to the target: the target heals, the giver has one fewer, with a log line and a fight scene. */
function givePotion(battle: Battle, giverId: string, targetId: string): Battle {
  const giver = findUnit(battle, giverId)!
  const target = findUnit(battle, targetId)!
  const healed = withHealing(target, POTION_HEAL)
  const after = replaceUnit(replaceUnit(battle, { ...giver, potions: potionsLeft(giver) - 1 }), healed)
  const logged = addLog(after, `${giver.name} ${POTION_ACTION} on ${target.name} (+${healed.hp - target.hp} HP).`)
  return withChangesScene(battle, logged, giverId, POTION_ACTION)
}
