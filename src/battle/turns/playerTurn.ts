/**
 * Your turn in a battle. For each adventurer you can:
 * - walk to a tile in range (and take it back before acting),
 * - then attack an enemy in reach, cast a spell or miracle (or aim one at a tile), or wait.
 *   Attacks with a bow, musket or mortar, and every spell and miracle, use
 *   up the party's supplies (see supplies.ts); without enough, they can't be used.
 * Acting greys the adventurer out until your next turn. Once everyone has
 * acted, or you press End turn, the enemies take their turn.
 *
 * During the enemy turn, a hit on an adventurer with a lance and shield
 * pauses for the parry arrow game; answerParry carries the turn on.
 *
 * A ranged attack comes with how the aiming game went (see aimAttempt.ts):
 * a bullseye hits a little harder, and a miss does no damage but still uses
 * the ammo and the adventurer's turn (the shot was fired).
 * A melee attack comes with how the strike game went (see strikeAttempt.ts):
 * stopped in the green it hits harder, in the yellow a bit softer, in the red
 * only weakly. It always lands (a dodge roll aside).
 *
 * Casting a spell (not a miracle) comes with how the casting game went (see
 * castAttempt.ts): a good cast hits harder, and a fizzle does nothing and
 * costs no MP or crystals, but still uses the adventurer's turn (so a bad
 * cast can't be tried again for free).
 *
 * Every command checks that it's allowed. If it isn't (wrong unit, out of
 * range, battle over...), the same battle comes back unchanged, because an
 * action can come from anywhere (a click, or later another player's browser).
 *
 * Helpers this file leans on: who can be hit is in reach.ts, the start of
 * your next turn in newTurn.ts, casting on a unit in spellCasting.ts.
 */
import { castAction, withChangesScene } from '../scenes/scenes'
import type { SeededDice } from '../../core/random'
import { addLog, afterHurt, findUnit, isPausedOrOver, livingUnits, moveTargets, replaceUnit, type Battle } from '../battleState'
import { tileKey, type Tile } from '../grid'
import { enemiesAct, runEnemyPhase } from './enemyPhase'
import { parryMatches, type PendingParry } from '../attacks/parry'
import { canCastAt, castAt } from '../magic/aimedSpells'
import { canAttack } from '../attacks/reach'
import { canRevive } from '../magic/revive'
import { canCast, isSpellId, SPELLS, type SpellId } from '../magic/spells'
import { castOnTarget } from '../magic/spellCasting'
import { judgeAim } from '../minigames/aimAttempt'
import { judgeStrike } from '../minigames/strikeAttempt'
import { judgeSpellCast } from '../minigames/castAttempt'
import { startPlayerTurn } from './newTurn'
import { strike } from '../attacks/strike'
import { isStructure } from '../board/structures'
import { canAfford, paySupplies } from '../party/supplies'
import type { BattleUnit } from '../units'
import { counterAttack } from '../attacks/counterAttack'

// Other files (the screen, the tests) import these from here, so they stay available from playerTurn.ts.
export { canAttack, inReach } from '../attacks/reach'
export { mpRegen } from './newTurn'

// ---------------------------------------------------------------------------
// Walking
// ---------------------------------------------------------------------------

/** Walk an adventurer to a tile. They can still act afterward. */
export function moveUnit(battle: Battle, unitId: string, to: Tile): Battle {
  const unit = readyAdventurer(battle, unitId)
  if (!unit || unit.moved || !moveTargets(battle, unit).has(tileKey(to))) return battle
  return replaceUnit(battle, { ...unit, tile: { x: to.x, y: to.y }, moved: true, movedFrom: unit.tile })
}

/** Take back a move, as long as the adventurer hasn't acted yet. */
export function cancelMove(battle: Battle, unitId: string): Battle {
  const unit = readyAdventurer(battle, unitId)
  if (!unit || !unit.movedFrom) return battle
  return replaceUnit(battle, { ...unit, tile: unit.movedFrom, moved: false, movedFrom: null })
}

// ---------------------------------------------------------------------------
// Acting: attack, cast, wait
// ---------------------------------------------------------------------------

/**
 * A normal attack on an enemy within the adventurer's reach.
 * `aim` is what the screen measured in the aiming game, for a ranged attack (see aimAttempt.ts);
 * `strike` is where the marker stopped in the strike game, for a melee attack (see strikeAttempt.ts).
 * Left out, it's a plain attack. A missed shot does no damage, but the ammo and the turn are used.
 */
export function attackUnit(battle: Battle, unitId: string, targetId: string, dice: SeededDice, aim?: unknown, strikeGame?: unknown): Battle {
  const unit = readyAdventurer(battle, unitId)
  const target = findUnit(battle, targetId)
  if (!unit || !target || !canAttack(unit, target, battle.map) || !canAfford(battle, unit, 'attack')) return battle

  const shot = judgeAim(unit, aim)
  // Only one of the two games applies to any attack (ranged or melee); the other one's power is 1.
  const power = shot.power * judgeStrike(unit, strikeGame).power
  const fired = replaceUnit(paySupplies(battle, unit, 'attack'), done(unit))
  const after = shot.missed ? missedShot(fired, unit, target, shot.tree === true) : strike(fired, unit.id, target.id, dice, { power })
  // An enemy with a counter attack hits back at a melee hit, if it's still standing (see counterAttack.ts).
  const countered = shot.missed ? after : counterAttack(after, unit.id, target.id, dice)
  return endTurnIfEveryoneActed(countered, dice)
}

/** The shot went wide: nothing happens to the target, it's only logged. (The aiming card already showed the miss, so there's no fight scene.) */
function missedShot(battle: Battle, unit: BattleUnit, target: BattleUnit, tree: boolean): Battle {
  if (tree) return addLog(battle, `${unit.name}’s shot hits the tree in front of ${target.name}.`)
  return addLog(battle, `${unit.name}’s shot misses ${target.name}.`)
}

/**
 * Cast a spell or miracle the adventurer knows on a target in range.
 * `attempt` is what the screen measured in the casting game (see castAttempt.ts); left out, it's a plain cast.
 */
export function castSpell(battle: Battle, unitId: string, spell: string, targetId: string, dice: SeededDice, attempt?: unknown): Battle {
  const unit = readyAdventurer(battle, unitId)
  const target = findUnit(battle, targetId)
  if (!unit || !target || !isSpellId(spell) || !canCastOnUnit(battle, unit, spell, target) || !canAfford(battle, unit, spell)) return battle

  const judged = judgeSpellCast(battle, unit, spell, attempt)
  if (judged.fizzled) return fizzle(battle, unit, spell, dice)
  const cast = castOnTarget(paySupplies(battle, unit, spell), done(unit), spell, target, dice, judged.power)
  // A damage spell may have felled the target (and won the battle).
  return endTurnIfEveryoneActed(afterHurt(cast, findUnit(cast, target.id)!), dice)
}

/** True if the spell can go on that unit: Revive on a fallen ally (see revive.ts), anything else on someone standing. */
export function canCastOnUnit(battle: Battle, unit: BattleUnit, spell: SpellId, target: BattleUnit): boolean {
  return SPELLS[spell].targets === 'fallen' ? canRevive(battle, unit, spell, target) : canCast(unit, spell, target, battle.map)
}

/** Cast an aimed spell (Fireball, Lightning Bolt, Ice Wall) at a tile. See aimedSpells.ts for what it hits, and castSpell for `attempt`. */
export function castSpellAt(battle: Battle, unitId: string, spell: string, at: Tile, dice: SeededDice, attempt?: unknown): Battle {
  const unit = readyAdventurer(battle, unitId)
  if (!unit || !isSpellId(spell) || !canCastAt(battle, unit, spell, at) || !canAfford(battle, unit, spell)) return battle

  const judged = judgeSpellCast(battle, unit, spell, attempt)
  if (judged.fizzled) return fizzle(battle, unit, spell, dice)
  const paid = paySupplies(battle, unit, spell)
  const cast = castAt(replaceUnit(paid, done(unit)), unit.id, spell, { x: at.x, y: at.y }, dice, judged.power)
  const shown = withChangesScene(battle, cast, unit.id, castAction(SPELLS[spell].name))
  return endTurnIfEveryoneActed(shown, dice)
}

/**
 * The casting game went badly: the spell fizzles. Nothing is paid and nothing
 * happens to anyone, but the adventurer has used their turn. (The casting card
 * already showed the fizzle, so there's no fight scene.)
 */
function fizzle(battle: Battle, unit: BattleUnit, spell: SpellId, dice: SeededDice): Battle {
  const flubbed = addLog(replaceUnit(battle, done(unit)), `${unit.name}’s ${SPELLS[spell].name} fizzles. No MP or crystals are used.`)
  return endTurnIfEveryoneActed(flubbed, dice)
}

/** Do nothing more this turn. */
export function waitUnit(battle: Battle, unitId: string, dice: SeededDice): Battle {
  const unit = readyAdventurer(battle, unitId)
  if (!unit) return battle
  return endTurnIfEveryoneActed(replaceUnit(battle, done(unit)), dice)
}

// ---------------------------------------------------------------------------
// Ending the turn, and the parry arrow game during the enemy turn
// ---------------------------------------------------------------------------

/** The enemies take their turn, then it's your turn again. */
export function endTurn(battle: Battle, dice: SeededDice): Battle {
  if (isPausedOrOver(battle)) return battle
  return afterEnemyTurn(runEnemyPhase(battle, dice))
}

/**
 * The answer to the parry arrow game: the keys pressed, like ["up", "left"].
 * The right arrows in order block the hit; anything else lets it land. Then
 * the rest of the enemies take their turn (which may pause for another parry).
 */
export function answerParry(battle: Battle, keys: readonly string[], dice: SeededDice): Battle {
  const parry = battle.parry
  if (battle.result !== 'fighting' || !parry) return battle
  const answered = resolveParry({ ...battle, parry: null }, parry, keys, dice)
  const notes = { slow: parry.slow, shielded: parry.shielded }
  return afterEnemyTurn(enemiesAct(answered, parry.enemiesLeft, notes, dice))
}

/**
 * The parried hit: blocked with the right arrows, landing otherwise. If either side has fallen
 * (or gone) since the arrow game came up, there's no hit left to block, so nothing happens.
 */
function resolveParry(battle: Battle, parry: PendingParry, keys: readonly string[], dice: SeededDice): Battle {
  const attacker = findUnit(battle, parry.attackerId)
  const target = findUnit(battle, parry.targetId)
  if (!attacker || !target || attacker.hp <= 0 || target.hp <= 0) return battle
  // Every arrow right: the hit is blocked, and a hero with a counter-attack weapon hits back (see counterAttack.ts).
  if (parryMatches(parry.arrows, keys)) return counterAttack(addLog(battle, `${target.name} parries ${attacker.name}!`), attacker.id, target.id, dice)
  // The parry card already showed this attack, so it gets no second fight scene.
  return strike(battle, attacker.id, target.id, dice, { halved: parry.shielded, showScene: false })
}

/** Once the enemies are done (and not paused on a parry), it's your turn again. */
function afterEnemyTurn(battle: Battle): Battle {
  return battle.result === 'fighting' && !battle.parry ? startPlayerTurn(battle) : battle
}

/** When every standing adventurer has acted, the turn ends by itself. */
function endTurnIfEveryoneActed(battle: Battle, dice: SeededDice): Battle {
  const everyoneActed = livingUnits(battle, 'party').every((unit) => unit.acted)
  return everyoneActed ? endTurn(battle, dice) : battle
}

// ---------------------------------------------------------------------------
// Who may act
// ---------------------------------------------------------------------------

/** The adventurer (or troop), if the battle is still on (not paused on a parry) and they're standing and haven't acted this turn. A cart or door never acts. */
function readyAdventurer(battle: Battle, unitId: string): BattleUnit | undefined {
  const unit = findUnit(battle, unitId)
  if (isPausedOrOver(battle) || !unit || !isPlayerControlled(unit) || unit.hp <= 0 || unit.acted) return undefined
  return unit
}

/** True for the units the player moves: adventurers and troops on your side, never a cart or door. */
function isPlayerControlled(unit: BattleUnit): boolean {
  return unit.side === 'party' && !isStructure(unit)
}

/** The adventurer after acting: greyed out, and the move can't be taken back any more. */
function done(unit: BattleUnit): BattleUnit {
  return { ...unit, moved: true, acted: true, movedFrom: null }
}
