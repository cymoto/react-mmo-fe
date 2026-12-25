/**
 * What the battle playground's setup form does (Info tab, see
 * BattlePlayground.tsx): changing troop counts, the heroes and the enemy list,
 * making up heroes, and saying when Play can't be pressed yet. Plain functions,
 * so they're easy to test.
 */
import type { BattleResult } from '../../../battle/battleState'
import { heroesOf, type PlaygroundSetup } from '../../../battle/setup/playground'
import { SPELL_IDS, SPELLS, type SpellId } from '../../../battle/magic/spells'
import { ARMOR } from '../../../config/armor'
import { BOSSES, ENEMIES } from '../../../config/enemies'
import { WEAPONS } from '../../../config/weapons'
import { gearInfo, type GearId } from '../../../gear/gear'
import { newAdventurer, type Adventurer } from '../../../heroes/adventurers'
import { rollHeroLook } from '../../../heroes/heroLook'
import { SeededDice } from '../../../core/random'
import { STAT_NAMES, type Stats } from '../../../heroes/stats'
import { MAX_ENEMIES } from '../../../config/fights'
import { MAX_PARTY } from '../../../config/quests'
import { GARRISON_MAX_LEVEL } from '../../../config/garrison'
import { noTroops, TROOP_KINDS, type TroopKind } from '../../../config/troops'

/** The most troops of one kind the form allows (more than fit on the map just wait in reserve). */
export const MAX_PLAYGROUND_TROOPS = 12
/** The most enemies the form allows: as many as the biggest real fight brings. */
export const MAX_PLAYGROUND_ENEMIES = MAX_ENEMIES
/** The highest garrison level and challenge rating the form offers. */
export const MAX_PLAYGROUND_LEVEL = GARRISON_MAX_LEVEL
export const MAX_PLAYGROUND_CR = 10
/** The most heroes the form allows (as many as a full quest party, MAX_PARTY). */
export const MAX_PLAYGROUND_HEROES = MAX_PARTY
/** The highest stat level a made-up hero can have (every stat is set to it). A guess: 10 is plenty for every item's needs. */
export const MAX_HERO_STAT = 10

/** What the form shows when the Info tab opens: an ambush, a small mixed squad and three bandits. */
export function defaultPlaygroundSetup(): PlaygroundSetup {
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
export function clampWhole(value: number, low: number, high: number): number {
  if (!Number.isFinite(value)) return low
  return Math.min(high, Math.max(low, Math.floor(value)))
}

/** The setup with that many of one troop kind (kept from 0 to the most allowed). */
export function withTroopCount(setup: PlaygroundSetup, kind: TroopKind, count: number): PlaygroundSetup {
  return { ...setup, troops: { ...setup.troops, [kind]: clampWhole(count, 0, MAX_PLAYGROUND_TROOPS) } }
}

/** The setup with one more enemy of this kind at the end (unless the list is full). */
export function withEnemyAdded(setup: PlaygroundSetup, kind: string): PlaygroundSetup {
  if (setup.enemies.length >= MAX_PLAYGROUND_ENEMIES) return setup
  return { ...setup, enemies: [...setup.enemies, kind] }
}

/** The setup without the enemy at this place in the list (0 is the first). */
export function withEnemyRemoved(setup: PlaygroundSetup, index: number): PlaygroundSetup {
  return { ...setup, enemies: setup.enemies.filter((_, at) => at !== index) }
}

/** Why Play can't be pressed yet, or null when it can. */
export function whyCantPlay(setup: PlaygroundSetup): string | null {
  const noTroopsPicked = TROOP_KINDS.every((kind) => setup.troops[kind] === 0)
  if (noTroopsPicked && heroesOf(setup).length === 0) return 'Add at least one troop or hero.'
  if (setup.enemies.length === 0) return 'Add at least one enemy.'
  return null
}

/** Every enemy kind the playground can add, by its id and name, sorted A to Z by name. */
export function enemyChoices(): { id: string; name: string }[] {
  return Object.entries(ENEMIES)
    .map(([id, stats]) => ({ id, name: stats.name }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** An enemy kind's name, like "Bandit brute". */
export function enemyName(kind: string): string {
  return ENEMIES[kind]?.name ?? kind
}

/** The line shown once the playground battle is over, or null while it's on. */
export function playgroundResultLine(result: BattleResult): string | null {
  if (result === 'won') return 'You won!'
  if (result === 'lost') return 'You lost.'
  return null
}

// ---------------------------------------------------------------------------
// Heroes
// ---------------------------------------------------------------------------

/** What the "make a hero" part of the form has picked: their weapon and armor (or none), one level for every stat, and their spells. */
export interface HeroDraft {
  weapon: GearId | null
  armor: GearId | null
  /** Every one of the hero's six stats is set to this. */
  statLevel: number
  spells: SpellId[]
}

/** What "make a hero" starts with: a short sword, leather armor and 4 in every stat (a guess at a fair middle). */
export function defaultHeroDraft(): HeroDraft {
  return { weapon: 'short-sword', armor: 'leather-armor', statLevel: 4, spells: [] }
}

/**
 * A made-up level 1 hero from the draft, numbered after the heroes already picked
 * ("hero-1", "Hero 1"). It's an ordinary adventurer, so the battle builds it with
 * the real rules (unitFromAdventurer). The gear's stat needs aren't checked: it's a playground.
 * Its look is rolled from dice seeded with its number, so Hero 1 always looks the same.
 */
export function madeUpHero(draft: HeroDraft, picked: readonly Adventurer[]): Adventurer {
  const number = nextHeroNumber(picked)
  const look = rollHeroLook(new SeededDice(number))
  const hero = newAdventurer(`hero-${number}`, `Hero ${number}`, statsAll(clampWhole(draft.statLevel, 1, MAX_HERO_STAT)), look)
  return { ...hero, gear: { weapon: draft.weapon, armor: draft.armor }, spells: [...draft.spells] }
}

/** One more than the highest "hero-N" picked so far, so no two made-up heroes ever share an id. */
function nextHeroNumber(picked: readonly Adventurer[]): number {
  const numbers = picked.map((hero) => /^hero-(\d+)$/.exec(hero.id)).map((match) => (match ? Number(match[1]) : 0))
  return Math.max(0, ...numbers) + 1
}

/** Six stats, every one at `level`. */
function statsAll(level: number): Stats {
  const stats = {} as Stats
  for (const name of STAT_NAMES) stats[name] = level
  return stats
}

/** The draft with this spell taken out if it was in, or put in if it wasn't. */
export function withSpellToggled(draft: HeroDraft, spell: SpellId): HeroDraft {
  const spells = draft.spells.includes(spell) ? draft.spells.filter((one) => one !== spell) : [...draft.spells, spell]
  return { ...draft, spells }
}

/** The setup with this hero added at the end (unless the list is full or that hero is already in it). */
export function withHeroAdded(setup: PlaygroundSetup, hero: Adventurer): PlaygroundSetup {
  const heroes = heroesOf(setup)
  if (heroes.length >= MAX_PLAYGROUND_HEROES) return setup
  if (heroes.some((picked) => picked.id === hero.id)) return setup
  return { ...setup, heroes: [...heroes, hero] }
}

/** The setup without the hero at this place in the list (0 is the first). */
export function withHeroRemoved(setup: PlaygroundSetup, index: number): PlaygroundSetup {
  return { ...setup, heroes: heroesOf(setup).filter((_, at) => at !== index) }
}

/** A picked hero for the list: their name and weapon, like "Hero 1 (Musket)", or just the name with no weapon. */
export function heroLabel(hero: Adventurer): string {
  return hero.gear.weapon ? `${hero.name} (${gearInfo(hero.gear.weapon).name})` : hero.name
}

/** A thing to pick in a drop-down: its id and the name shown. */
export interface Choice<Id extends string = string> {
  id: Id
  name: string
}

/** Every weapon, by id and name, in the armory's order. */
export function weaponChoices(): Choice<GearId>[] {
  return (Object.keys(WEAPONS) as GearId[]).map((id) => ({ id, name: gearInfo(id).name }))
}

/** Every armor and robe, by id and name, in the armory's order. */
export function armorChoices(): Choice<GearId>[] {
  return (Object.keys(ARMOR) as GearId[]).map((id) => ({ id, name: gearInfo(id).name }))
}

/** Every spell and miracle, by id and name, in the shops' order. */
export function spellChoices(): Choice<SpellId>[] {
  return SPELL_IDS.map((id) => ({ id, name: SPELLS[id].name }))
}

/** Every quest villain that can be fought as a boss. */
export function bossChoices(): string[] {
  return Object.keys(BOSSES)
}
