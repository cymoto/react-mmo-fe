/**
 * The enemy turn. Each enemy, one after another, asks the AI module
 * (src/battle/ai) what to do, then does it: walks to the tile the AI picked
 * and hits the adventurer it picked, if any. How each enemy chooses depends
 * on its AI tags: a plain enemy charges the nearest adventurer, a guardian
 * protects vulnerable allies, an assassin hunts the weakest adventurer, and so on.
 *
 * The mode the AI chose (attacking, guarding, fleeing...) is saved on the
 * enemy, so next turn's choice can depend on it.
 *
 * The fight's "start" notes from quest events only change the first enemy turn
 * (see fightStart.ts):
 * - headstart: the enemies lose that turn (unless it's also an ambush),
 * - slow: they walk 1 tile less,
 * - shield: the party takes half damage.
 *
 * Poisoned enemies lose a little HP as their turn starts (see poison.ts).
 *
 * Special enemies use their abilities (see abilities.ts): a bog slime heals
 * at the start of its turn, a wraith drains every hero near it instead of
 * attacking, a powder keg blows up instead of hitting, Dr Warmachine
 * fires twice, with its gun or, up close, its flamethrower (see warMachine.ts),
 * the dragon boss breathes fire on the biggest group of heroes (see flameBreath.ts),
 * and the Lich of Ehramast raises thralls around it after it walks, then attacks
 * as usual (see summon.ts). The new thralls first act on the next enemy turn.
 *
 * An enemy priest heals instead of hitting when an ally is badly hurt, and
 * a hit on an adventurer with a lance and shield pauses the turn for the
 * parry arrow game (see parry.ts).
 *
 * A coward that ran away and ends its turn with nobody from the party close
 * by catches its breath and gets back a little HP (see cowardRest.ts).
 * A chaos siren that neither walked nor attacked rests and gets back more
 * (see restHeal.ts). An enemy gets at most one of the two in a turn.
 */
import { decideTurn, type AiPlan } from '../ai/decideTurn'
import type { AiMode } from '../ai/brain'
import type { SeededDice } from '../../core/random'
import { addLog, findUnit, livingUnits, replaceUnit, type Battle } from '../battleState'
import { blast, drainLife, drainTargets, regenerate } from '../abilities/abilities'
import { poisonTick } from '../statusEffects/poison'
import { catchBreath } from './cowardRest'
import { canRestInPlace, restInPlace, type TurnDeeds } from '../abilities/restHeal'
import { sameTile } from '../grid'
import { hasHeadStart, turnNotesFor, type TurnNotes } from '../setup/fightStart'
import { rollParryArrows, triggersParry, type PendingParry } from '../attacks/parry'
import { withChangesScene } from '../scenes/scenes'
import { canCast } from '../magic/spells'
import { castOnTarget } from '../magic/spellCasting'
import { breatheFire } from '../abilities/flameBreath'
import { strike } from '../attacks/strike'
import { raiseThralls } from '../abilities/summon'
import { isWarMachine, warMachineVolley } from '../abilities/warMachine'
import type { BattleUnit } from '../units'

// Other files import these from here, so they stay available from enemyPhase.ts.
export { hasHeadStart, type TurnNotes }

/** The whole enemy turn: lost to a head start, or every standing enemy acts in turn order. */
export function runEnemyPhase(battle: Battle, dice: SeededDice): Battle {
  if (battle.result !== 'fighting') return battle
  const isFirst = battle.enemyPhasesDone === 0
  const counted = { ...battle, enemyPhasesDone: battle.enemyPhasesDone + 1 }

  if (isFirst && hasHeadStart(battle)) {
    return addLog(counted, 'Head start! The enemies lose their first turn.')
  }
  return enemiesAct(poisonTick(addLog(counted, 'Enemy turn.'), 'enemy'), enemyTurnOrder(battle), turnNotesFor(battle, isFirst), dice)
}

/** The ids of the standing enemies, in the order they act on their turn. The screen shows it too. */
export function enemyTurnOrder(battle: Battle): string[] {
  return livingUnits(battle, 'enemy').map((enemy) => enemy.id)
}

/**
 * The enemies in `queue` act one after another. If one of them attacks
 * someone who can parry, the turn pauses there (battle.parry is set) and the
 * rest wait; answering the arrow game carries on with them (see playerTurn.ts).
 */
export function enemiesAct(battle: Battle, queue: readonly string[], notes: TurnNotes, dice: SeededDice): Battle {
  let current = battle
  for (let index = 0; index < queue.length; index++) {
    if (current.result !== 'fighting') break
    const enemiesLeft = queue.slice(index + 1)
    current = enemyAct(current, queue[index], dice, notes, enemiesLeft)
    if (current.parry) break
  }
  return current
}

// ---------------------------------------------------------------------------
// One enemy's turn
// ---------------------------------------------------------------------------

/**
 * One enemy does what its AI decided: walk, remember its mode, raise the dead (the lich),
 * then heal, hit, or wait for a parry.
 */
function enemyAct(battle: Battle, enemyId: string, dice: SeededDice, notes: TurnNotes, enemiesLeft: string[]): Battle {
  if (findUnit(battle, enemyId)!.hp <= 0) return battle
  const healed = regenerateFirst(battle, enemyId)
  const enemy = findUnit(healed, enemyId)!
  const plan = decideTurn(healed, enemyId, slowedMoveRange(enemy, notes))
  const { battle: walked, enemy: afterWalking } = walkAndRemember(healed, enemy, plan)
  // The lich raises its thralls where it now stands, before it attacks (so a parry pause can't skip it).
  const summoned = raiseThralls(walked, enemyId)
  const acted = carryOutPlan(summoned, afterWalking, plan, dice, notes, enemiesLeft)
  return restAtTurnEnd(acted, enemyId, deedsOf(enemy, plan))
}

/** What the enemy did this turn, for the rest rules: walked off its tile, and hit or cast at someone. */
function deedsOf(before: BattleUnit, plan: AiPlan): TurnDeeds {
  return { walked: !sameTile(plan.moveTo, before.tile), attacked: Boolean(plan.targetId || plan.spell) }
}

/**
 * The end of an enemy's turn: it may get some HP back, by one rule at most (never both):
 * - a chaos siren that stayed still all turn rests (see restHeal.ts),
 * - otherwise, a coward that ran clear of the party catches its breath (see cowardRest.ts).
 * Each comes with a fight scene so the board shows the "+HP".
 * Not while the turn is paused on a parry or once the battle is over.
 */
function restAtTurnEnd(battle: Battle, enemyId: string, deeds: TurnDeeds): Battle {
  if (battle.parry || battle.result !== 'fighting') return battle
  if (canRestInPlace(findUnit(battle, enemyId)!, deeds)) {
    return withChangesScene(battle, restInPlace(battle, enemyId, deeds), enemyId, 'rests', [], true)
  }
  return withChangesScene(battle, catchBreath(battle, enemyId), enemyId, 'catches its breath', [], true)
}

/** A bog slime heals a little before it does anything else (with a fight scene, as it's its own target). */
function regenerateFirst(battle: Battle, enemyId: string): Battle {
  return withChangesScene(battle, regenerate(battle, enemyId), enemyId, 'regenerates', [], true)
}

/**
 * How far the enemy walks this turn: 1 less when the fight started "slow", but the slow
 * never takes away its last tile. An enemy that can't walk at all (0) still can't.
 */
function slowedMoveRange(enemy: BattleUnit, notes: TurnNotes): number {
  const cut = notes.slow && enemy.moveRange > 1 ? 1 : 0
  return enemy.moveRange - cut
}

/** The enemy walks to the tile the AI picked and remembers its new mode (and the log notes a change of heart). */
function walkAndRemember(battle: Battle, enemy: BattleUnit, plan: AiPlan): { battle: Battle; enemy: BattleUnit } {
  const walked = { ...enemy, tile: plan.moveTo, ai: enemy.ai && { ...enemy.ai, mode: plan.mode } }
  return { battle: announceModeChange(replaceUnit(battle, walked), enemy, plan.mode), enemy: walked }
}

/**
 * After walking, the enemy does one thing, checked in this order:
 * cast its spell, breathe fire (the dragon), drain life (a wraith), nothing (no target), blow up (a powder keg),
 * fire its volley (Dr Warmachine), start the parry arrow game, or a plain hit.
 */
function carryOutPlan(battle: Battle, enemy: BattleUnit, plan: AiPlan, dice: SeededDice, notes: TurnNotes, enemiesLeft: string[]): Battle {
  if (plan.spell) return enemyCasts(battle, enemy, plan, dice)
  // The dragon breathes fire on everyone in the square instead of clawing one hero.
  if (plan.breath) return withChangesScene(battle, breatheFire(battle, enemy.id, plan.breath, dice, notes.shielded), enemy.id, BREATH_ACTION)
  // A wraith drains everyone close by instead of attacking one hero.
  if (drainTargets(battle, enemy).length > 0) return withChangesScene(battle, drainLife(battle, enemy.id), enemy.id, 'drains life')
  if (!plan.targetId) return battle
  // A powder keg blows up instead of hitting.
  if (enemy.ability?.kind === 'blast') return withChangesScene(battle, blast(battle, enemy.id, dice, notes.shielded), enemy.id, 'blows up')
  // Dr Warmachine attacks twice: its gun, or its flamethrower on heroes right next to it.
  if (isWarMachine(enemy)) return warMachineVolley(battle, enemy.id, plan.targetId, dice, notes.shielded)
  const target = findUnit(battle, plan.targetId)!
  if (triggersParry(enemy, target)) return startParry(battle, enemy, target, dice, notes, enemiesLeft)
  return strike(battle, enemy.id, plan.targetId, dice, { halved: notes.shielded })
}

/** The fight scene's words for the dragon's flame breath (src/config/effects.ts picks its picture by them). */
export const BREATH_ACTION = 'breathes fire'

/** An enemy priest casts its spell (Heal) on the ally the AI picked, if it still can. */
function enemyCasts(battle: Battle, caster: BattleUnit, plan: AiPlan, dice: SeededDice): Battle {
  const spell = plan.spell!
  const target = findUnit(battle, plan.targetId!)!
  if (!canCast(caster, spell, target, battle.map)) return battle
  return castOnTarget(battle, caster, spell, target, dice)
}

/** Pauses the enemy turn on the arrow game, before the hit lands. */
function startParry(
  battle: Battle,
  attacker: BattleUnit,
  target: BattleUnit,
  dice: SeededDice,
  notes: TurnNotes,
  enemiesLeft: string[],
): Battle {
  const parry = pendingParry(attacker, target, dice, notes, enemiesLeft)
  return addLog({ ...battle, parry }, `${attacker.name} attacks ${target.name}. Parry!`)
}

/** The paused attack, saved on the battle until the arrow game is answered. Rolls the arrows to press. */
function pendingParry(attacker: BattleUnit, target: BattleUnit, dice: SeededDice, notes: TurnNotes, enemiesLeft: string[]): PendingParry {
  // Copy only the two turn notes: the notes passed in can be a whole earlier PendingParry, whose
  // attacker, arrows and queue must not carry over into this new one.
  return { attackerId: attacker.id, targetId: target.id, arrows: rollParryArrows(dice), enemiesLeft, slow: notes.slow, shielded: notes.shielded }
}

/** Adds a log line when an enemy wakes up or starts to run, so players can see the AI change its mind. */
function announceModeChange(battle: Battle, before: BattleUnit, mode: AiMode): Battle {
  const wasMode = before.ai?.mode
  if (wasMode === mode) return battle
  if (wasMode === 'waiting') return addLog(battle, `${before.name} notices you!`)
  if (mode === 'fleeing') return addLog(battle, `${before.name} tries to get away!`)
  return battle
}
