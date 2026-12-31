/**
 * What an enemy does on its turn once it has walked where the AI picked
 * (see enemyPhase.ts for the whole turn). One thing, checked in this order:
 * - an enemy priest casts its spell (Heal) on a badly hurt ally,
 * - the dragon boss breathes fire on the biggest group of heroes (see flameBreath.ts),
 * - a wraith drains every hero near it instead of attacking (see abilities.ts),
 * - the Pirate Captain fires its pistol and swings its sword (see boarding/pirateCaptain.ts),
 *   even with no one picked (its pistol may still reach someone),
 * - nothing, if the AI picked no one to hit,
 * - a powder keg blows up instead of hitting,
 * - Dr Warmachine fires twice, with its gun or, up close, its flamethrower (see warMachine.ts),
 * - a hit on an adventurer with a lance and shield pauses the turn for the
 *   parry arrow game (see parry.ts),
 * - otherwise a plain hit.
 */
import type { AiPlan } from '../ai/decideTurn'
import type { SeededDice } from '../../core/random'
import { addLog, findUnit, type Battle } from '../battleState'
import { blast, drainLife, drainTargets } from '../abilities/abilities'
import type { TurnNotes } from '../setup/fightStart'
import { rollParryArrows, triggersParry, type PendingParry } from '../attacks/parry'
import { fistsHitBack } from '../../uniqueHeroes/combat/fistCounter'
import { withChangesScene } from '../scenes/scenes'
import { canCast } from '../magic/spells'
import { castOnTarget } from '../magic/spellCasting'
import { breatheFire } from '../abilities/flameBreath'
import { strike } from '../attacks/strike'
import { isWarMachine, warMachineVolley } from '../abilities/warMachine'
import { isPistolAndSword, pistolAndSwordTurn } from '../boarding/pirateCaptain'
import type { BattleUnit } from '../units'
import { hitTakerOf } from '../../uniqueHeroes/combat/guardLinks'

/**
 * After walking, the enemy does one thing, checked in this order:
 * cast its spell, breathe fire (the dragon), drain life (a wraith), pistol and sword (the Pirate Captain),
 * nothing (no target), blow up (a powder keg),
 * fire its volley (Dr Warmachine), start the parry arrow game, or a plain hit (which Vairess punches back at).
 */
export const carryOutPlan = (battle: Battle, enemy: BattleUnit, plan: AiPlan, dice: SeededDice, notes: TurnNotes, enemiesLeft: string[]): Battle => {
  if (plan.spell) return enemyCasts(battle, enemy, plan, dice)
  // The dragon breathes fire on everyone in the square instead of clawing one hero.
  if (plan.breath) return withChangesScene(battle, breatheFire(battle, enemy.id, plan.breath, dice, notes.shielded), enemy.id, BREATH_ACTION)
  // A wraith drains everyone close by instead of attacking one hero.
  if (drainTargets(battle, enemy).length > 0) return withChangesScene(battle, drainLife(battle, enemy.id), enemy.id, 'drains life')
  // The Pirate Captain shoots and strikes in the same turn.
  if (isPistolAndSword(enemy)) return pistolAndSwordTurn(battle, enemy.id, plan.targetId, dice, notes.shielded)
  if (!plan.targetId) return battle
  // A powder keg blows up instead of hitting.
  if (enemy.ability?.kind === 'blast') return withChangesScene(battle, blast(battle, enemy.id, dice, notes.shielded), enemy.id, 'blows up')
  // Dr Warmachine attacks twice: its gun, or its flamethrower on heroes right next to it.
  if (isWarMachine(enemy)) return warMachineVolley(battle, enemy.id, plan.targetId, dice, notes.shielded)
  // Penelope takes the hit for the ally she guards, so the parry (or Vairess's punch back) is hers to make, not theirs.
  const target = hitTakerOf(battle, findUnit(battle, plan.targetId)!)
  if (triggersParry(enemy, target)) return startParry(battle, enemy, target, dice, notes, enemiesLeft)
  const hit = strike(battle, enemy.id, plan.targetId, dice, { halved: notes.shielded })
  // Vairess can't parry but hits back at a melee hit straight away (see uniqueHeroes/combat/fistCounter.ts).
  return fistsHitBack(hit, enemy.id, target.id, dice)
}

/** The fight scene's words for the dragon's flame breath (src/config/effects.ts picks its picture by them). */
export const BREATH_ACTION = 'breathes fire'

/** An enemy priest casts its spell (Heal) on the ally the AI picked, if it still can. */
const enemyCasts = (battle: Battle, caster: BattleUnit, plan: AiPlan, dice: SeededDice): Battle => {
  const spell = plan.spell!
  const target = findUnit(battle, plan.targetId!)!
  if (!canCast(caster, spell, target, battle.map)) return battle
  return castOnTarget(battle, caster, spell, target, dice)
}

/** Pauses the enemy turn on the arrow game, before the hit lands. */
const startParry = (
  battle: Battle,
  attacker: BattleUnit,
  target: BattleUnit,
  dice: SeededDice,
  notes: TurnNotes,
  enemiesLeft: string[],
): Battle => {
  const parry = pendingParry(attacker, target, dice, notes, enemiesLeft)
  return addLog({ ...battle, parry }, `${attacker.name} attacks ${target.name}. Parry!`)
}

/** The paused attack, saved on the battle until the arrow game is answered. Rolls the arrows to press. */
const pendingParry = (attacker: BattleUnit, target: BattleUnit, dice: SeededDice, notes: TurnNotes, enemiesLeft: string[]): PendingParry => {
  // Copy only the two turn notes: the notes passed in can be a whole earlier PendingParry, whose
  // attacker, arrows and queue must not carry over into this new one.
  return { attackerId: attacker.id, targetId: target.id, arrows: rollParryArrows(dice), enemiesLeft, slow: notes.slow, shielded: notes.shielded }
}
