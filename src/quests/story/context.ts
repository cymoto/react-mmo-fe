/**
 * The story context: what a choice's effects and conditions can see and change.
 *
 * When you pick a choice, the rules make a working copy of the quest's run
 * (party HP, quest bonuses, tags, notes for the next fight), let the effects
 * change that copy, and then save it back into a new game state. The state
 * you started from is never changed.
 */
import type { Adventurer } from '../../heroes/adventurers'
import type { SeededDice } from '../../core/random'
import type { Stats } from '../../heroes/stats'
import type { Words } from './fillBlanks'
import type { Supplies } from '../../map/resources'
import type { QuestReward } from '../questBoard'
import type { ExpeditionRun } from '../expeditions/expeditionTypes'

/**
 * Notes for the next battle, written by quest effects like { "fight": "ambush" },
 * { "spawn": "bone_hound", "count": 2 } or { "buffNextBattle": "STR", "add": 1 }.
 * The battle reads them when it starts (see battle/setup.ts), and then they're cleared.
 */
export interface NextFight {
  /** How the fight starts: "ambush" (enemies first), "headstart" (you first), "shield" or "slow". */
  start: string[]
  /** Extra enemies by type. A negative number means that many fewer. */
  enemies: Record<string, number>
  /** The boss's HP goes up or down by this many percent. */
  bossPercent: number
  /** Every minion's HP goes up or down by this many percent (not the boss's). */
  enemyHp: number
  /** Every minion's attack goes up or down by this many percent (not the boss's). */
  enemyAttack: number
  /** Stat changes that only last the next battle, by adventurer id, like { a1: { strength: 1 } }. */
  buffs: Record<string, Partial<Stats>>
  /** Moves that start ready, like { move: 'ult', adventurer: 'a3' }. */
  ready: { move: string; adventurer: string }[]
}

/** The part of a quest that story effects change. */
export interface StoryRun {
  /** The adventurers on the quest (ids), in the order they were picked (the order makes no difference). */
  party: string[]
  /** Each party member's HP during the quest, by adventurer id. */
  hp: Record<string, number>
  /** Stat changes from events, by adventurer id. They last until the quest ends. */
  statBonus: Record<string, Partial<Stats>>
  /** Tags the quest picked up, like "wolf_friends", that later choices can check. */
  tags: string[]
  nextFight: NextFight
  /** The supplies the party carries (arrows, gunpowder...). Events can add or take some. */
  supplies: Supplies
  /** What the quest pays when the party comes home. Events can raise or lower the copper. */
  reward: QuestReward
  /** On an expedition (see expeditions/expeditionTypes.ts): its haul, the site at this stop, a fight a choice started. Left out on any other quest. */
  expedition?: ExpeditionRun
}

export interface StoryContext {
  /** The working copy of the run. Effects change it directly. */
  run: StoryRun
  /** Every hired adventurer, so the party's names and stats can be looked up. */
  roster: readonly Adventurer[]
  /** The quest's seeded dice. Every chance roll uses these. */
  dice: SeededDice
  /** Narration lines written so far, already filled in. */
  lines: string[]
  /** Words that stay the same all quest, like { place: 'Ashmoor', villain: 'the Bone Abbot' }. */
  words: Words
}

/** A next fight that nothing has changed yet: no extra enemies, buffs or head starts. */
export const emptyNextFight = (): NextFight => {
  return { start: [], enemies: {}, bossPercent: 0, ready: [], enemyHp: 0, enemyAttack: 0, buffs: {} }
}

/** A deep copy of a run, so effects can change it without touching the saved state. */
export const copyRun = (run: StoryRun): StoryRun => {
  // structuredClone copies plain data all the way down.
  return structuredClone(run)
}
