/**
 * A strike: one unit's normal attack on another (a sword swing, an arrow, a
 * musket shot, an enemy's claw). Both sides use it: adventurers on your turn
 * (see playerTurn.ts) and enemies on theirs (see enemyPhase.ts).
 *
 * In order:
 * 1. Roll for a dodge, then roll the damage (see combat.ts).
 * 2. A Barrier on the target takes some off (see barrier.ts).
 * 3. Take off the HP, write it in the log, and see if the target fell.
 * 4. A special enemy's ability may add to the hit (see onHit in abilities.ts).
 * 5. Add a fight scene for the screen to play (see scenes.ts).
 */
import { blockDamage } from './barrier'
import type { SeededDice } from '../core/random'
import { onHit } from './abilities'
import { addLog, afterHurt, findUnit, replaceUnit, type Battle } from './battleState'
import { resolveAttack } from './combat'
import { withChangesScene, type SceneResult } from './scenes'
import { withDamageTaken } from './hitPoints'
import type { BattleUnit } from './units'

/**
 * One unit's normal attack on another: roll for a dodge, take off the damage,
 * write it in the log, and see if the battle is over.
 * `halved` is true while the party is shielded (a quest event's "shield" note).
 * `showScene` adds a fight scene for the screen (see scenes.ts); a hit that the
 * parry card already showed passes false, so it isn't shown twice.
 */
export function strike(battle: Battle, attackerId: string, targetId: string, dice: SeededDice, halved = false, showScene = true): Battle {
  const attacker = findUnit(battle, attackerId)!
  const target = findUnit(battle, targetId)!
  const { dodged, damage } = rollStrike(battle, attacker, target, dice, halved)
  const after = dodged ? addLog(battle, `${target.name} dodges ${attacker.name}.`) : landHit(battle, attacker, target, damage)
  if (!showScene) return after
  // The target's own result is named; anyone a boulder's splash or a chill also caught is found by comparing.
  const targetResult: SceneResult = { unitId: targetId, change: dodged ? 'dodge' : 'hit', amount: damage }
  return withChangesScene(battle, after, attackerId, 'attacks', [targetResult])
}

/** Rolls the dodge and the damage, then lets a Barrier take some off. A dodge does 0. */
function rollStrike(battle: Battle, attacker: BattleUnit, target: BattleUnit, dice: SeededDice, halved: boolean): { dodged: boolean; damage: number } {
  const { dodged, damage: rolled } = resolveAttack(attacker, target, dice, halved, battle.map)
  return { dodged, damage: dodged ? 0 : blockDamage(target, rolled) }
}

/** The hit lands: take off the damage, log it, see who fell, then any ability the attacker has adds to it. */
function landHit(battle: Battle, attacker: BattleUnit, target: BattleUnit, damage: number): Battle {
  const hurt = withDamageTaken(target, damage)
  const logged = addLog(replaceUnit(battle, hurt), `${attacker.name} hits ${target.name} for ${damage}.`)
  // A special enemy's ability may add to the hit (a boulder's splash, a siphon, a chill).
  return onHit(afterHurt(logged, hurt), attacker, hurt, damage)
}
