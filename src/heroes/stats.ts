/**
 * Stats: the six numbers that describe what an adventurer is good at,
 * and the HP, MP and Divinity worked out from them.
 * There are no classes: you build each adventurer however you like.
 * The numbers in the formulas live in src/config/adventurers.ts.
 */
import {
  DIVINITY_PER_FAITH,
  HP_BASE,
  HP_PER_LEVEL,
  HP_PER_STRENGTH,
  HP_PER_TOUGHNESS,
  MP_PER_INTELLIGENCE,
  MP_PER_WISDOM,
} from '../config/adventurers'

/** Every stat, in the order screens list them. */
// Charisma is taken out for now (it may come back later).
export const STAT_NAMES = ['strength', 'intelligence', 'agility', 'wisdom', 'faith', 'toughness'] as const

export type StatName = (typeof STAT_NAMES)[number]

/** One number per stat, like { strength: 4, intelligence: 2, ... }. */
export type Stats = Record<StatName, number>

/**
 * The lowest stats something needs, like { strength: 3, toughness: 2 }.
 * Gear needs these to be equipped, and spells need them to be learned.
 * A stat that isn't listed isn't needed at all.
 */
export type StatNeeds = Partial<Record<StatName, number>>

/** How one stat is shown on screen. */
export interface StatInfo {
  /** The full name, like "Strength". */
  label: string
  /** The three-letter short name, like "STR". */
  short: string
  /** What the stat does, in a few words. */
  does: string
}

/** The name shown on screen and what each stat does. */
export const STAT_INFO: Record<StatName, StatInfo> = {
  strength: { label: 'Strength', short: 'STR', does: 'Physical attack damage' },
  intelligence: { label: 'Intelligence', short: 'INT', does: 'Spell damage, max MP, and learning spells' },
  agility: { label: 'Agility', short: 'AGI', does: 'Dodge, battle movement, casting spells, bows and daggers' },
  wisdom: { label: 'Wisdom', short: 'WIS', does: 'MP regen, magic resistance, muskets and aiming' },
  faith: { label: 'Faith', short: 'FAI', does: 'Learning miracles, heal power and Divinity' },
  toughness: { label: 'Toughness', short: 'TOU', does: 'Less physical damage taken, more HP, and armor' },
}

/** True if the text is one of the six stats. Actions come in as plain data, so the rules check. */
export const isStatName = (name: string): name is StatName => {
  return (STAT_NAMES as readonly string[]).includes(name)
}

/** All six stats added together. Used to tell how good a recruit is. */
export const statTotal = (stats: Stats): number => {
  return STAT_NAMES.reduce((total, name) => total + stats[name], 0)
}

/** The stats with a bonus (like a quest's changes) added to each, never below 0. A stat the bonus leaves out stays as it is. */
export const withStatBonus = (stats: Stats, bonus: Partial<Stats>): Stats => {
  const result = { ...stats }
  for (const name of STAT_NAMES) result[name] = Math.max(0, stats[name] + (bonus[name] ?? 0))
  return result
}

/** Most damage an adventurer can take: 10, plus 3 per Toughness, 1 per Strength and 5 per level. */
export const maxHp = (stats: Stats, level: number): number => {
  return HP_BASE + HP_PER_TOUGHNESS * stats.toughness + HP_PER_STRENGTH * stats.strength + HP_PER_LEVEL * level
}

/** MP pays for spells: 2 per Intelligence plus 1 per Wisdom. */
export const maxMp = (stats: Stats): number => {
  return MP_PER_INTELLIGENCE * stats.intelligence + MP_PER_WISDOM * stats.wisdom
}

/** Divinity pays for miracles: 2 per Faith. */
export const maxDivinity = (stats: Stats): number => {
  return DIVINITY_PER_FAITH * stats.faith
}

/**
 * True if every stat in the needs is at least as high as it asks.
 * Used by both the armory (can they equip it?) and the spellbook (can they learn it?).
 */
export const meetsStatNeeds = (stats: Stats, needs: StatNeeds): boolean => {
  return neededStats(needs).every(([stat, lowest]) => stats[stat] >= lowest)
}

/** Lowest stats in words, like "Intelligence 3, Agility 2" (the stores and the Info tab use it). */
export const describeStatNeeds = (needs: StatNeeds): string => {
  return neededStats(needs)
    .map(([stat, lowest]) => `${STAT_INFO[stat].label} ${lowest}`)
    .join(', ')
}

/**
 * The needs as a list of [stat, lowest value] pairs, in the order they were written.
 * (Object.entries loses the key types, so this one cast lives here instead of in every caller.)
 */
const neededStats = (needs: StatNeeds): [StatName, number][] => {
  return Object.entries(needs) as [StatName, number][]
}
