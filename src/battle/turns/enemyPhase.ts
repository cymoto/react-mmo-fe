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
 * at the start of its turn, and the Lich of Ehramast raises thralls around it
 * after it walks, then attacks as usual (see summon.ts). The new thralls first
 * act on the next enemy turn. What an enemy does once it has walked (cast, breathe
 * fire, drain life, blow up, fire a volley, hit, or wait for a parry) is in
 * enemyAction.ts.
 *
 * In a boarding battle a pirate rifleman with a potion uses it on a badly hurt ally
 * next to it instead of walking and shooting (see boarding/potions.ts).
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
import { regenerate } from '../abilities/abilities'
import { poisonTick } from '../statusEffects/poison'
import { catchBreath } from './cowardRest'
import { canRestInPlace, restInPlace, type TurnDeeds } from '../abilities/restHeal'
import { sameTile, type Tile } from '../grid'
import { withFacingToward } from '../board/facing'
import type { BreathDirection } from '../abilities/flameBreath'
import { hasHeadStart, turnNotesFor, type TurnNotes } from '../setup/fightStart'
import { withChangesScene } from '../scenes/scenes'
import { raiseThralls } from '../abilities/summon'
import type { BattleUnit } from '../units'
import { carryOutPlan } from './enemyAction'
import { enemyUsesPotion } from '../boarding/potions'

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
 * rest wait; answering the arrow game carries on with them (see answerParry in endTurn.ts).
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
 * then heal, hit, or wait for a parry. (Or, with a potion and a badly hurt ally beside it, it uses the potion.)
 */
function enemyAct(battle: Battle, enemyId: string, dice: SeededDice, notes: TurnNotes, enemiesLeft: string[]): Battle {
  if (findUnit(battle, enemyId)!.hp <= 0) return battle
  const healed = regenerateFirst(battle, enemyId)
  // A pirate rifleman may spend its turn on a potion for a badly hurt ally beside it.
  const potion = enemyUsesPotion(healed, enemyId)
  if (potion !== healed) return potion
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

/**
 * The enemy walks to the tile the AI picked and remembers its new mode (and the log notes a change of heart).
 * It turns the way it walked, then toward whoever (or whichever way) it's about to hit (see board/facing.ts).
 */
function walkAndRemember(battle: Battle, enemy: BattleUnit, plan: AiPlan): { battle: Battle; enemy: BattleUnit } {
  const stepped = { ...withFacingToward(enemy, plan.moveTo), tile: plan.moveTo, ai: enemy.ai && { ...enemy.ai, mode: plan.mode } }
  const aimedAt = aimedTile(battle, stepped, plan)
  const walked = aimedAt ? withFacingToward(stepped, aimedAt) : stepped
  return { battle: announceModeChange(replaceUnit(battle, walked), enemy, plan.mode), enemy: walked }
}

/**
 * The tile the enemy aims at after walking, to turn toward: its target's, or for the dragon's
 * flame breath one step the way it breathes. Null when it aims at nobody.
 */
function aimedTile(battle: Battle, enemy: BattleUnit, plan: AiPlan): Tile | null {
  if (plan.breath) return { x: enemy.tile.x + BREATH_SIDEWAYS_STEP[plan.breath], y: enemy.tile.y }
  const target = plan.targetId ? findUnit(battle, plan.targetId) : undefined
  return target ? target.tile : null
}

/** How far left (-1) or right (+1) each way of breathing fire goes. Up and down go neither way, so the dragon keeps its facing. */
const BREATH_SIDEWAYS_STEP: Record<BreathDirection, number> = { up: 0, down: 0, left: -1, right: 1 }

/** Adds a log line when an enemy wakes up or starts to run, so players can see the AI change its mind. */
function announceModeChange(battle: Battle, before: BattleUnit, mode: AiMode): Battle {
  const wasMode = before.ai?.mode
  if (wasMode === mode) return battle
  if (wasMode === 'waiting') return addLog(battle, `${before.name} notices you!`)
  if (mode === 'fleeing') return addLog(battle, `${before.name} tries to get away!`)
  return battle
}
