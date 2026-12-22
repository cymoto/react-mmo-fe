/**
 * Effects: what happens when you pick a choice.
 *
 * A choice's "chosen" list is run one step at a time. A plain string is
 * narration. An object is an effect, and which effect it is comes from its
 * key: { "heal": 15, "to": "party" } is a heal. Each effect is one entry in the
 * EFFECTS table below, so a new kind of effect is one new entry.
 *
 * Effects change the context's working copy of the run (see context.ts).
 */
import { checkCondition } from './conditions'
import type { StoryContext } from './context'
import { fillBlanks } from './fillBlanks'
import { partyMembers, partyWords } from './party'
import { statForCode } from './statCodes'
import { findTargets } from './targets'
import type { Condition, Step } from './types'

type Effect = (step: Record<string, unknown>, ctx: StoryContext) => void

const EFFECTS: Record<string, Effect> = {
  /** Narration, the same as a plain string step. */
  say: (step, ctx) => narrate(String(step.say), ctx),
  /** Raise (or with a negative number, lower) a stat for the rest of the quest. */
  stat: (step, ctx) => changeStat(step, ctx),
  /** Get HP back now, up to max HP. */
  heal: (step, ctx) => changeHp(step, ctx, Number(step.heal)),
  /** Lose HP now, but never below 1. */
  hurt: (step, ctx) => changeHp(step, ctx, -Number(step.hurt)),
  /** Run "then" if the condition holds, else "else". */
  /** Runs "then" or "else". A stat check here is a roll (see conditions.ts). */
  if: (step, ctx) => runSteps(stepList(checkCondition(step.if as Condition, ctx, 'rolled') ? step.then : step.else), ctx),
  /** Give the quest a tag that later choices can check with hasTag. */
  addTag: (step, ctx) => {
    if (!ctx.run.tags.includes(String(step.addTag))) ctx.run.tags.push(String(step.addTag))
  },
  // The next five only write notes for the next battle. Battles come in phase 6.
  fight: (step, ctx) => void ctx.run.nextFight.start.push(String(step.fight)),
  spawn: (step, ctx) => addEnemies(ctx, String(step.spawn), countOf(step)),
  remove: (step, ctx) => addEnemies(ctx, String(step.remove), -countOf(step)),
  boss: (step, ctx) => void (ctx.run.nextFight.bossPercent += Number(step.boss)),
  ready: (step, ctx) => {
    for (const adventurer of findTargets(targetOf(step), ctx)) ctx.run.nextFight.ready.push({ move: String(step.ready), adventurer })
  },
}

/** Fields that go with an effect but aren't its name. */
const HELPER_FIELDS = ['to', 'count', 'add', 'then', 'else', 'who']

/** Runs every step in order. */
export function runSteps(steps: readonly Step[], ctx: StoryContext): void {
  for (const step of steps) runStep(step, ctx)
}

function runStep(step: Step, ctx: StoryContext): void {
  if (typeof step === 'string') {
    narrate(step, ctx)
    return
  }
  const name = effectName(step)
  // Unknown effects do nothing here. The loader reports them when the game starts.
  if (name) EFFECTS[name](step, ctx)
}

/** Which effect a step is ("say" for plain text), or undefined if it isn't one the table knows. */
export function effectName(step: Step): string | undefined {
  if (typeof step === 'string') return 'say'
  return Object.keys(step).find((key) => !HELPER_FIELDS.includes(key) && key in EFFECTS)
}

/** Adds a line of narration with the quest's and the party's blanks filled. */
function narrate(text: string, ctx: StoryContext): void {
  ctx.lines.push(fillBlanks(text, { ...ctx.words, ...partyWords(ctx) }))
}

function changeStat(step: Record<string, unknown>, ctx: StoryContext): void {
  const stat = statForCode(step.stat)
  if (!stat) return
  for (const id of findTargets(targetOf(step), ctx)) {
    const bonus = ctx.run.statBonus[id] ?? {}
    ctx.run.statBonus[id] = { ...bonus, [stat]: (bonus[stat] ?? 0) + Number(step.add ?? 0) }
  }
}

/**
 * Adds (or with a negative amount, takes) HP, kept between 1 and max HP.
 * Someone at 0 HP has fallen (in a battle, from phase 6), and story effects leave them alone.
 */
function changeHp(step: Record<string, unknown>, ctx: StoryContext, amount: number): void {
  const targets = findTargets(targetOf(step), ctx)
  for (const member of partyMembers(ctx)) {
    if (!targets.includes(member.id) || member.hp <= 0) continue
    ctx.run.hp[member.id] = Math.min(member.maxHp, Math.max(1, member.hp + amount))
  }
}

function addEnemies(ctx: StoryContext, enemy: string, count: number): void {
  const enemies = ctx.run.nextFight.enemies
  enemies[enemy] = (enemies[enemy] ?? 0) + count
}

/** "count" defaults to 1. */
function countOf(step: Record<string, unknown>): number {
  return typeof step.count === 'number' ? step.count : 1
}

function targetOf(step: Record<string, unknown>): string | undefined {
  return typeof step.to === 'string' ? step.to : undefined
}

function stepList(value: unknown): Step[] {
  return Array.isArray(value) ? (value as Step[]) : []
}
