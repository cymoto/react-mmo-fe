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

export const BATTLE_EFFECTS: Record<string, EffectType> = {
  /** How the next fight starts, like an ambush (the enemies go first). */
  fight: {
    fields: [],
    check: (step) => (String(step.fight) in FIGHT_STARTS ? [] : [`has an unknown start "${String(step.fight)}"`]),
    run: (step, ctx) => {
      ctx.run.nextFight.start.push(String(step.fight))
      return FIGHT_STARTS[String(step.fight)]
    },
  },
  /** Extra enemies of one kind in the next battle. */
  spawn: {
    fields: ['count'],
    check: (step) => checkEnemy(step, 'spawn'),
    run: (step, ctx) => {
      const count = countOf(step)
      addEnemies(ctx, String(step.spawn), count)
      return spawnLine(String(step.spawn), count)
    },
  },
  /** Fewer enemies in the next battle (that kind first, then any other minion). */
  remove: {
    fields: ['count'],
    check: (step) => checkEnemy(step, 'remove'),
    run: (step, ctx) => {
      const count = countOf(step)
      // A negative count in the notes means that many fewer (see NextFight in context.ts).
      addEnemies(ctx, String(step.remove), -count)
      return removeLine(count)
    },
  },
  /** The boss's HP goes up or down by this many percent. */
  boss: {
    fields: [],
    check: (step) => needsNumber(step, 'boss'),
    run: (step, ctx) => {
      const percent = numberField(step, 'boss')
      ctx.run.nextFight.bossPercent += percent
      const villain = capitalizeFirst(ctx.words.villain ?? 'The boss')
      return `${villain} ${percent >= 0 ? 'grows stronger' : 'is weakened'} (${signed(percent)}% HP).`
    },
  },
  /** Every minion's HP goes up or down by this many percent. */
  enemyHp: {
    fields: [],
    check: (step) => needsNumber(step, 'enemyHp'),
    run: (step, ctx) => {
      const percent = numberField(step, 'enemyHp')
      ctx.run.nextFight.enemyHp += percent
      return `The enemies ahead are ${percent >= 0 ? 'on guard' : 'worn down'} (${signed(percent)}% HP).`
    },
  },
  /** Every minion's attack goes up or down by this many percent. */
  enemyAttack: {
    fields: [],
    check: (step) => needsNumber(step, 'enemyAttack'),
    run: (step, ctx) => {
      const percent = numberField(step, 'enemyAttack')
      ctx.run.nextFight.enemyAttack += percent
      return `The enemies ahead are ${percent >= 0 ? 'fired up' : 'shaken'} (${signed(percent)}% attack).`
    },
  },
  /** A move that starts ready. Quiet for now: skills and ults aren't in battles yet. */
  ready: {
    fields: ['to'],
    run: (step, ctx) => {
      for (const adventurer of findTargets(targetOf(step), ctx)) ctx.run.nextFight.ready.push({ move: String(step.ready), adventurer })
      return undefined
    },
  },
}

/** A spawn or remove needs a known enemy kind and, if it gives a count, a whole number over 0. */
function checkEnemy(step: EffectStep, name: string): string[] {
  const problems = isEnemyKind(String(step[name])) ? [] : [`has an unknown enemy "${String(step[name])}"`]
  const count = step.count
  const badCount = count !== undefined && !(Number.isInteger(count) && (count as number) > 0)
  return badCount ? [...problems, 'needs a count of 1 or more'] : problems
}

/** Adds `count` (or with a negative count, takes away) enemies of this kind in the next battle's notes. */
function addEnemies(ctx: StoryContext, enemy: string, count: number): void {
  const enemies = ctx.run.nextFight.enemies
  enemies[enemy] = (enemies[enemy] ?? 0) + count
}

/** "count" defaults to 1. */
function countOf(step: EffectStep): number {
  return typeof step.count === 'number' ? step.count : 1
}

/** "One more enemy in the next battle (Bone hound)." or "2 more enemies in the next battle (Bone hound ×2)." */
export function spawnLine(kind: string, count: number): string {
  const name = ENEMIES[kind]?.name ?? kind
  const what = count === 1 ? name : `${name} ×${count}`
  const howMany = count === 1 ? 'One more enemy' : `${count} more enemies`
  return `${howMany} in the next battle (${what}).`
}

/** "One fewer enemy in the next battle." or "2 fewer enemies in the next battle." */
export function removeLine(count: number): string {
  const howMany = count === 1 ? 'One fewer enemy' : `${count} fewer enemies`
  return `${howMany} in the next battle.`
}
