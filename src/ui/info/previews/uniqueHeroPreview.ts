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
import { checkLine, choiceAfterCheck } from '../../../uniqueHeroes/quests/choiceChecks'
import { effectLines } from '../../../uniqueHeroes/quests/choiceEffects'
import { questChainOf, UNIQUE_QUESTS } from '../../../uniqueHeroes/quests/questBook'
import type { BattleScene, EventScene, Scene, SceneChoice, SceneId, UniqueQuest } from '../../../uniqueHeroes/quests/questTypes'
import { uniqueGearLines, type UniqueGearLine } from '../../../uniqueHeroes/uniqueGear'
import { newUniqueAdventurer } from '../../../uniqueHeroes/uniqueHeroes'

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
 * notes), or the scene's next one. A battle goes on as if it was won. A choice with a stat check
 * goes on as if the check passed, or as if it failed when `checkFails` is true (nothing is rolled).
 * With choices showing and none of them picked, nothing changes. Once the quest is won, it stays won.
 */
export const goOnInPreview = (story: UniqueQuest, step: DialoguePreviewStep, choice?: number, checkFails = false): DialoguePreviewStep => {
  const scene = previewScene(story, step)
  if (!scene) return { sceneId: null, notes: [] }
  if (scene.kind === 'battle') return { sceneId: scene.next, notes: [] }
  const choices = scene.choices ?? []
  if (choices.length === 0) return { sceneId: scene.next ?? null, notes: [] }
  // "?? -1" turns a missing choice into one that's never in the list.
  const picked = choices[choice ?? -1]
  if (!picked) return step
  const outcome = choiceAfterCheck(picked, !checkFails)
  const checkLines = picked.check ? [checkLine(picked.check, !checkFails)] : []
  return { sceneId: outcome.next, notes: [...checkLines, ...choiceNotes(outcome)] }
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
const PREVIEW_YOU_NAME = 'Rowan'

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

/** The hero's weapon and skills in plain words, one line each (the Info tab shows them too, so they live in src/info/uniqueHeroKit.ts). */
export { abilityLines } from '../../../info/uniqueHeroKit'
