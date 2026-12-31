/**
 * What's inside an expedition site (n): when a site event comes up, what's inside is rolled in
 * secret from the event's "site" list (each a name from "insides" in expeditions.json, by weight),
 * and so is how many of each enemy. The party only learns it by going in, by scouting ahead, or
 * from a hint: with Wisdom wisdom.hint or more the event says what the signs show, and with
 * wisdom.count or more roughly how many too.
 */
import type { SeededDice } from '../../core/random'
import type { SetEnemy } from '../../uniqueHeroes/quests/questTypes'
import type { InsideEnemy } from '../kinds/expeditionKind'
import { EXPEDITION_KIND } from '../kinds/questKinds'
import { pickWeighted } from '../story/weightedPick'
import type { StoryEvent } from '../story/types'
import type { ExpeditionRun, SiteRoll } from './expeditionTypes'

/** What's inside this event's site, rolled with the dice, or null for an event that isn't a site (or names nothing known). */
export const rollSite = (event: StoryEvent, dice: SeededDice): SiteRoll | null => {
  if (!event.site) return null
  // An entry with no weight counts as 1.
  const picked = pickWeighted(event.site, (entry) => entry.weight ?? 1, dice)
  const inside = picked && Object.hasOwn(EXPEDITION_KIND.insides, picked.inside) ? EXPEDITION_KIND.insides[picked.inside] : undefined
  if (!picked || !inside) return null
  return { inside: picked.inside, foe: inside.foe, enemies: inside.enemies.flatMap((enemy) => rollEnemies(enemy, dice)), bonusPercent: inside.bonusPercent }
}

/** Between the line's least and most of this enemy (one roll), each written the same way. */
const rollEnemies = (enemy: InsideEnemy, dice: SeededDice): SetEnemy[] => {
  const count = dice.rollBetween(enemy.min, enemy.max)
  const { min: _min, max: _max, ...written } = enemy
  return Array.from({ length: count }, () => ({ ...written }))
}

/**
 * What a party with this best Wisdom notices about the site, for the event's setup line: nothing
 * below wisdom.hint, the hint from there, and roughly how many from wisdom.count (none for an empty site).
 */
export const siteHint = (site: SiteRoll, bestWisdom: number): string => {
  const { wisdom, insides } = EXPEDITION_KIND
  if (bestWisdom < wisdom.hint) return ''
  const hint = insides[site.inside]?.hint ?? ''
  if (bestWisdom < wisdom.count || site.enemies.length === 0) return hint
  return `${hint} By the signs, ${roughCountWords(site.enemies.length)} of them.`
}

/** "just one", "a few", "several"...: the first rough count whose "atMost" covers this many, or the last one. */
export const roughCountWords = (count: number): string => {
  const counts = EXPEDITION_KIND.roughCounts
  return (counts.find((rough) => count <= rough.atMost) ?? counts[counts.length - 1])?.words ?? `${count}`
}

/** What the trip would bring home now: the base haul with every percent added, rounded, never below 0. */
export const expeditionHaulSoFar = (expedition: ExpeditionRun): number => {
  return Math.max(0, Math.round((expedition.baseHaul * (100 + expedition.haulPercent)) / 100))
}
