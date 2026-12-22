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

/** The name shown on screen and what each stat does. */
export const STAT_INFO: Record<StatName, { label: string; short: string; does: string }> = {
  strength: { label: 'Strength', short: 'STR', does: 'Physical attack damage' },
  intelligence: { label: 'Intelligence', short: 'INT', does: 'Spell damage, max MP, and learning spells' },
  agility: { label: 'Agility', short: 'AGI', does: 'Dodge, battle movement, casting spells, bows and daggers' },
  wisdom: { label: 'Wisdom', short: 'WIS', does: 'MP regen, magic resistance and muskets' },
  faith: { label: 'Faith', short: 'FAI', does: 'Learning miracles, heal power and Divinity' },
  toughness: { label: 'Toughness', short: 'TOU', does: 'Less physical damage taken, more HP, and armor' },
}

/** All six stats added together. Used to tell how good a recruit is. */
export function statTotal(stats: Stats): number {
  return STAT_NAMES.reduce((total, name) => total + stats[name], 0)
}

/** Most damage an adventurer can take: 10, plus 3 per Toughness, 1 per Strength and 5 per level. */
export function maxHp(stats: Stats, level: number): number {
  return HP_BASE + HP_PER_TOUGHNESS * stats.toughness + HP_PER_STRENGTH * stats.strength + HP_PER_LEVEL * level
}

/** MP pays for spells: 2 per Intelligence plus 1 per Wisdom. */
export function maxMp(stats: Stats): number {
  return MP_PER_INTELLIGENCE * stats.intelligence + MP_PER_WISDOM * stats.wisdom
}

/** Divinity pays for miracles: 2 per Faith. */
export function maxDivinity(stats: Stats): number {
  return DIVINITY_PER_FAITH * stats.faith
}

/** Lowest stats in words, like "Intelligence 3, Agility 2" (the stores and the Info tab use it). */
export function describeStatNeeds(needs: Partial<Record<StatName, number>>): string {
  return (Object.entries(needs) as [StatName, number][]).map(([stat, lowest]) => `${STAT_INFO[stat].label} ${lowest}`).join(', ')
}
