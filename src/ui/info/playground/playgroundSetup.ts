/**
 * What the battle playground's setup form does (Info tab, see
 * BattlePlayground.tsx): changing troop counts and the enemy list, the boss
 * and enemy choices, and saying when Play can't be pressed yet. Making up
 * heroes and the hero list are in heroDrafts.ts. Plain functions, so they're
 * easy to test.
 */
import type { BattleResult } from '../../../battle/battleState'
import { heroesOf, type PlaygroundSetup } from '../../../battle/setup/playground'
import { BOSSES, ENEMIES } from '../../../config/enemies'
import { MAX_ENEMIES } from '../../../config/fights'
import { GARRISON_MAX_LEVEL } from '../../../config/garrison'
import { noTroops, TROOP_KINDS, type TroopKind } from '../../../config/troops'

/** The most troops of one kind the form allows (more than fit on the map just wait in reserve). */
export const MAX_PLAYGROUND_TROOPS = 12
/** The most enemies the form allows: as many as the biggest real fight brings. */
export const MAX_PLAYGROUND_ENEMIES = MAX_ENEMIES
/** The highest garrison level and challenge rating the form offers. */
export const MAX_PLAYGROUND_LEVEL = GARRISON_MAX_LEVEL
export const MAX_PLAYGROUND_CR = 10

/** What the form shows when the Info tab opens: an ambush, a small mixed squad and three bandits. */
export const defaultPlaygroundSetup = (): PlaygroundSetup => {
  return {
    map: 'ambush',
    troops: { ...noTroops(), rifleman: 2, guard: 2, priest: 1 },
    enemies: ['bandit', 'bandit_archer', 'bandit_brute'],
    garrisonLevel: 1,
    challengeRating: 1,
    heroes: [],
    boss: null,
  }
}

/** A whole number from `low` to `high`; anything that isn't a number counts as `low`. */
export const clampWhole = (value: number, low: number, high: number): number => {
  if (!Number.isFinite(value)) return low
  return Math.min(high, Math.max(low, Math.floor(value)))
}

/** The setup with that many of one troop kind (kept from 0 to the most allowed). */
export const withTroopCount = (setup: PlaygroundSetup, kind: TroopKind, count: number): PlaygroundSetup => {
  return { ...setup, troops: { ...setup.troops, [kind]: clampWhole(count, 0, MAX_PLAYGROUND_TROOPS) } }
}

/** The setup with one more enemy of this kind at the end (unless the list is full). */
export const withEnemyAdded = (setup: PlaygroundSetup, kind: string): PlaygroundSetup => {
  if (setup.enemies.length >= MAX_PLAYGROUND_ENEMIES) return setup
  return { ...setup, enemies: [...setup.enemies, kind] }
}

/** The setup without the enemy at this place in the list (0 is the first). */
export const withEnemyRemoved = (setup: PlaygroundSetup, index: number): PlaygroundSetup => {
  return { ...setup, enemies: setup.enemies.filter((_, at) => at !== index) }
}

/** Why Play can't be pressed yet, or null when it can. */
export const whyCantPlay = (setup: PlaygroundSetup): string | null => {
  const noTroopsPicked = TROOP_KINDS.every((kind) => setup.troops[kind] === 0)
  if (noTroopsPicked && heroesOf(setup).length === 0) return 'Add at least one troop or hero.'
  if (setup.enemies.length === 0) return 'Add at least one enemy.'
  return null
}

/** Every enemy kind the playground can add, by its id and name, sorted A to Z by name. */
export const enemyChoices = (): { id: string; name: string }[] => {
  return Object.entries(ENEMIES)
    .map(([id, stats]) => ({ id, name: stats.name }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** An enemy kind's name, like "Bandit brute". */
export const enemyName = (kind: string): string => {
  return ENEMIES[kind]?.name ?? kind
}

/** The line shown once the playground battle is over, or null while it's on. */
export const playgroundResultLine = (result: BattleResult): string | null => {
  if (result === 'won') return 'You won!'
  if (result === 'lost') return 'You lost.'
  return null
}

/** Every quest villain that can be fought as a boss. */
export const bossChoices = (): string[] => {
  return Object.keys(BOSSES)
}
