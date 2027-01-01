/**
 * Effects on the next battle: how it starts, more or fewer enemies, tougher or
 * weaker enemies, and the boss's HP. They only write notes in the run's
 * nextFight (see context.ts); the battle reads them when it starts (see
 * battle/setup.ts), and then they're cleared.
 *
 * - fight:       { "fight": "ambush" }  how the fight starts (see FIGHT_STARTS).
 * - spawn:       { "spawn": "bone_hound", "count": 2 }  extra enemies of a kind (count defaults to 1).
 * - remove:      { "remove": "skeleton", "count": 1 }  fewer enemies: that kind first, then any
 *                other minion if there aren't enough of that kind, so "fewer" always means fewer.
 * - boss:        { "boss": -10 }  the boss's HP, in percent.
 * - enemyHp:     { "enemyHp": 20 }  every minion's HP, in percent (not the boss's).
 * - enemyAttack: { "enemyAttack": -10 }  every minion's attack, in percent (not the boss's).
 * - ready:       { "ready": "ult", "to": "best_STR" }  a move that starts ready. Written down, but
 *                not used yet, because there are no skills or ults in battles yet.
 */
import { ENEMIES, isEnemyKind } from '../../../config/enemies'
import { hintFor } from '../../../contentCheck/wordHints'
import { unknownEnemyProblem } from './enemyNames'
import type { StoryContext } from '../context'
import { findTargets } from '../targets'
import { capitalizeFirst, needsNumber, numberField, signed, targetOf, type EffectStep, type EffectType } from './effectType'

/** The ways a fight can start, and what each means, as the player is told. */
export const FIGHT_STARTS: Record<string, string> = {
  ambush: 'The enemies will get the first move in the next battle.',
  headstart: 'You will get the first move in the next battle.',
  shield: 'The party starts the next battle shielded (half damage on the first enemy turn).',
  slow: 'The enemies start the next battle slowed (1 less move on their first turn).',
}

/** A fight needs one of the known starts (see FIGHT_STARTS). */
const checkFightStart = (step: EffectStep): string[] => {
  const start = String(step.fight)
  return start in FIGHT_STARTS ? [] : [`has an unknown start "${start}"${hintFor(start, Object.keys(FIGHT_STARTS))}`]
}

/** Notes how the next fight starts, and tells the player what that means. */
const noteFightStart = (step: EffectStep, ctx: StoryContext): string => {
  const start = String(step.fight)
  ctx.run.nextFight.start.push(start)
  return FIGHT_STARTS[start]
}

/** Notes extra enemies of the step's kind: "One more enemy in the next battle (Bone hound)." */
const spawnEnemies = (step: EffectStep, ctx: StoryContext): string => {
  const count = countOf(step)
  addEnemies(ctx, String(step.spawn), count)
  return spawnLine(String(step.spawn), count)
}

/** Notes fewer enemies: "One fewer enemy in the next battle." */
const removeEnemies = (step: EffectStep, ctx: StoryContext): string => {
  const count = countOf(step)
  // A negative count in the notes means that many fewer (see NextFight in context.ts).
  addEnemies(ctx, String(step.remove), -count)
  return removeLine(count)
}

/** Notes a change to the boss's HP: "The Bone Abbot grows stronger (+10% HP)." */
const changeBossHp = (step: EffectStep, ctx: StoryContext): string => {
  const percent = numberField(step, 'boss')
  ctx.run.nextFight.bossPercent += percent
  const villain = capitalizeFirst(ctx.words.villain ?? 'The boss')
  return `${villain} ${upOrDown(percent, 'grows stronger', 'is weakened')} (${signed(percent)}% HP).`
}

/** Notes a change to every minion's HP: "The enemies ahead are on guard (+20% HP)." */
const changeMinionHp = (step: EffectStep, ctx: StoryContext): string => {
  const percent = numberField(step, 'enemyHp')
  ctx.run.nextFight.enemyHp += percent
  return `The enemies ahead are ${upOrDown(percent, 'on guard', 'worn down')} (${signed(percent)}% HP).`
}

/** Notes a change to every minion's attack: "The enemies ahead are shaken (-10% attack)." */
const changeMinionAttack = (step: EffectStep, ctx: StoryContext): string => {
  const percent = numberField(step, 'enemyAttack')
  ctx.run.nextFight.enemyAttack += percent
  return `The enemies ahead are ${upOrDown(percent, 'fired up', 'shaken')} (${signed(percent)}% attack).`
}

/** Notes a ready move for everyone the step targets. Nothing is said yet. */
const noteReadyMoves = (step: EffectStep, ctx: StoryContext): undefined => {
  for (const adventurer of findTargets(targetOf(step), ctx)) ctx.run.nextFight.ready.push({ move: String(step.ready), adventurer })
  return undefined
}

/** The word for a rise (0 counts as a rise) or for a drop. */
const upOrDown = (percent: number, up: string, down: string): string => {
  return percent >= 0 ? up : down
}

/** A spawn or remove needs a known enemy kind and, if it gives a count, a whole number over 0. */
const checkEnemy = (step: EffectStep, name: string): string[] => {
  const problems = isEnemyKind(String(step[name])) ? [] : [unknownEnemyProblem(String(step[name]))]
  const count = step.count
  const badCount = count !== undefined && !(Number.isInteger(count) && (count as number) > 0)
  return badCount ? [...problems, 'needs a count of 1 or more'] : problems
}

/** Adds `count` (or with a negative count, takes away) enemies of this kind in the next battle's notes. */
const addEnemies = (ctx: StoryContext, enemy: string, count: number): void => {
  const enemies = ctx.run.nextFight.enemies
  enemies[enemy] = (enemies[enemy] ?? 0) + count
}

/** The step's "count", or 1 when it gives none. */
const countOf = (step: EffectStep): number => {
  return typeof step.count === 'number' ? step.count : 1
}

/** "One more enemy in the next battle (Bone hound)." or "2 more enemies in the next battle (Bone hound ×2)." */
export const spawnLine = (kind: string, count: number): string => {
  const name = ENEMIES[kind]?.name ?? kind
  const what = count === 1 ? name : `${name} ×${count}`
  const howMany = count === 1 ? 'One more enemy' : `${count} more enemies`
  return `${howMany} in the next battle (${what}).`
}

/** "One fewer enemy in the next battle." or "2 fewer enemies in the next battle." */
export const removeLine = (count: number): string => {
  const howMany = count === 1 ? 'One fewer enemy' : `${count} fewer enemies`
  return `${howMany} in the next battle.`
}

export const BATTLE_EFFECTS: Record<string, EffectType> = {
  /** How the next fight starts, like an ambush (the enemies go first). */
  fight: { fields: [], check: checkFightStart, run: noteFightStart },
  /** Extra enemies of one kind in the next battle. */
  spawn: { fields: ['count'], check: (step) => checkEnemy(step, 'spawn'), run: spawnEnemies },
  /** Fewer enemies in the next battle (that kind first, then any other minion). */
  remove: { fields: ['count'], check: (step) => checkEnemy(step, 'remove'), run: removeEnemies },
  /** The boss's HP goes up or down by this many percent. */
  boss: { fields: [], check: (step) => needsNumber(step, 'boss'), run: changeBossHp },
  /** Every minion's HP goes up or down by this many percent. */
  enemyHp: { fields: [], check: (step) => needsNumber(step, 'enemyHp'), run: changeMinionHp },
  /** Every minion's attack goes up or down by this many percent. */
  enemyAttack: { fields: [], check: (step) => needsNumber(step, 'enemyAttack'), run: changeMinionAttack },
  /** A move that starts ready. Quiet for now: skills and ults aren't in battles yet. */
  ready: { fields: ['to'], run: noteReadyMoves },
}
