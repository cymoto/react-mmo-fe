/**
 * The rules behind the Unique heroes preview (see UniqueHeroesPreview.tsx): walking through a
 * unique hero's quest scene by scene, and the hero's gear and abilities in plain words.
 *
 * The preview never touches the real game. Where the quest's rules go through the game state
 * (advanceUniqueQuest in uniqueHeroes/quests/questScenes.ts), this file only follows the quest's
 * data: which scene comes next, and what a choice would do. A battle is skipped as if it was won.
 * Plain functions with no React, so they can be tested on their own.
 */
import { UNIQUE_HEROES, type UniqueHeroId } from '../../../config/uniqueHeroes'
import { ENEMIES } from '../../../config/enemies'
import { createNewGame, type GameState } from '../../../core/gameState'
import { newAdventurer } from '../../../heroes/adventurers'
import { DEFAULT_HERO_LOOK } from '../../../heroes/heroLook'
import { startingCharacterStats } from '../../../heroes/playerCharacter'
import { effectLines } from '../../../uniqueHeroes/quests/choiceEffects'
import { questChainOf, UNIQUE_QUESTS } from '../../../uniqueHeroes/quests/questBook'
import type { BattleScene, EventScene, Scene, SceneChoice, SceneId, UniqueQuest } from '../../../uniqueHeroes/quests/questTypes'
import { twinPistolsAttack, uniqueGearLines, type UniqueGearLine } from '../../../uniqueHeroes/uniqueGear'
import { newUniqueAdventurer } from '../../../uniqueHeroes/uniqueHeroes'
import { capitalize } from '../../shared/text/capitalize'

// ---------------------------------------------------------------------------
// Walking through a quest
// ---------------------------------------------------------------------------

/** Where the preview is: the scene showing (null once the quest is won), and what the last choice did. */
export interface DialoguePreviewStep {
  sceneId: SceneId | null
  notes: string[]
}

/** Every quest of the unique hero's chain, in step order, straight from the quest files (a new file shows up here by itself). */
export const questsOfHero = (heroId: UniqueHeroId, book: Record<string, UniqueQuest> = UNIQUE_QUESTS): UniqueQuest[] => {
  return questChainOf(heroId, book)
}

/** A quest as the quest picker lists it: its step and name, like "1. the blue-haired gunslinger (noelani-1)". */
export const questPickerLabel = (quest: UniqueQuest): string => {
  return `${quest.step}. ${quest.name} (${quest.id})`
}

/** Every scene's id in the quest, its start scene first, for the scene picker. */
export const previewSceneIds = (story: UniqueQuest): SceneId[] => {
  return [story.start, ...Object.keys(story.scenes).filter((id) => id !== story.start)]
}

/** The preview at a scene (the quest's start scene if none is picked), with no notes yet. */
export const startPreview = (story: UniqueQuest, sceneId: SceneId = story.start): DialoguePreviewStep => {
  return { sceneId, notes: [] }
}

/** The scene the preview is at, or undefined once the quest is won (or for an id the quest doesn't have). */
export const previewScene = (story: UniqueQuest, step: DialoguePreviewStep): Scene | undefined => {
  const { sceneId } = step
  return sceneId !== null && Object.hasOwn(story.scenes, sceneId) ? story.scenes[sceneId] : undefined
}

/**
 * The preview after going on from its scene: where the picked choice leads (with what it did as
 * notes), or the scene's next one. A battle goes on as if it was won. With choices showing and
 * none of them picked, nothing changes. Once the quest is won, it stays won.
 */
export const goOnInPreview = (story: UniqueQuest, step: DialoguePreviewStep, choice?: number): DialoguePreviewStep => {
  const scene = previewScene(story, step)
  if (!scene) return { sceneId: null, notes: [] }
  if (scene.kind === 'battle') return { sceneId: scene.next, notes: [] }
  const choices = scene.choices ?? []
  if (choices.length === 0) return { sceneId: scene.next ?? null, notes: [] }
  // "?? -1" turns a missing choice into one that's never in the list.
  const picked = choices[choice ?? -1]
  return picked ? { sceneId: picked.next, notes: choiceNotes(picked) } : step
}

/** What a choice did, as the game would show it at the top of the next scene: its own lines, then its HP and reward changes. */
const choiceNotes = (choice: SceneChoice): string[] => {
  return [...(choice.result ?? []), ...effectLines(choice.effects ?? {})]
}

/** A battle or event scene in one line: "Battle: the Rattlesnake Gang (Bandit, Bandit, ...)" or "Event: The canyon climb". */
export const sceneCardLine = (scene: BattleScene | EventScene): string => {
  if (scene.kind === 'event') return `Event: ${scene.title}`
  const enemies = scene.enemies.map((enemy) => enemy.name ?? ENEMIES[enemy.kind]?.name ?? enemy.kind)
  return `Battle: ${scene.foe} (${enemies.join(', ')})`
}

/** The made-up name of the sample character of your own who speaks as "you" in the preview (a guess). */
export const PREVIEW_YOU_NAME = 'Rowan'

/**
 * A throwaway game for the dialogue box's speakers: a sample character of your own (so "you" lines
 * have a name and a portrait, and {you} is filled in) and the unique hero on the roster. It is never
 * sent to the game or saved.
 */
export const previewSampleState = (heroId: UniqueHeroId): GameState => {
  const you = newAdventurer('preview-you', PREVIEW_YOU_NAME, startingCharacterStats(), DEFAULT_HERO_LOOK)
  return { ...createNewGame(0), adventurers: [you, newUniqueAdventurer(heroId)], playerHeroId: you.id }
}

// ---------------------------------------------------------------------------
// The hero's gear and abilities
// ---------------------------------------------------------------------------

/** One gear level as the preview lists it: the level, its upgrade price in copper, and the weapon and outfit at that level. */
export interface GearLevelRow {
  level: number
  price: number
  weapon: UniqueGearLine
  armor: UniqueGearLine
}

/** The hero's gear at every level, 1 to the top, read through the same rules the Barracks uses. */
export const gearLevelRows = (heroId: UniqueHeroId): GearLevelRow[] => {
  return UNIQUE_HEROES[heroId].gearLevels.map((gearLevel, index) => {
    const level = index + 1
    const lines = uniqueGearLines({ ...newUniqueAdventurer(heroId), uniqueGearLevel: level })!
    return { level, price: gearLevel.price, ...lines }
  })
}

/** The hero's weapon and skill in plain words, from the config: one line for the twin pistols, one for Dash. */
export const abilityLines = (heroId: UniqueHeroId): string[] => {
  const hero = UNIQUE_HEROES[heroId]
  const { pistols, dash } = hero
  const pistolLine =
    `${pistols.name}: each shot reaches ${pistols.range} tiles and hits ${pistols.musketDamageTimes}x as hard as a musket ` +
    `(attack +${twinPistolsAttack(hero)} at gear level 1, plus Strength). ${pistols.shotsPerTurn} shots a turn, at one enemy or two, ` +
    `moving between and after them. Each shot uses ${pistols.gunpowderPerShot} gunpowder. No parry and no counter attack.`
  const uses = howOften(dash.cooldownTurns)
  const dashLine =
    `${dash.name}: up to ${dash.maxTiles} tiles in a straight line (up, down, left or right), through enemies and allies and over lakes ` +
    `without hurting anyone, never through mountains or walls, onto a free tile. ${capitalize(uses)}; ${hero.name} can still shoot ` +
    `and walk the rest of the move after it.`
  return [pistolLine, dashLine]
}

/** How often a skill with this wait can be used, in words: "once every 3 turns", "once a turn", or "no limit on how often" for no wait. */
const howOften = (cooldownTurns: number): string => {
  if (cooldownTurns <= 0) return 'no limit on how often'
  return cooldownTurns === 1 ? 'once a turn' : `once every ${cooldownTurns} turns`
}
