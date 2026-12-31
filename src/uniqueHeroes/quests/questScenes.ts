/**
 * Going from scene to scene on a unique hero's quest (see questTypes.ts for the scenes).
 *
 * - At a dialogue or event scene, the player reads it and goes on (advanceUniqueQuest):
 *   to its `next`, or, if it ends with choices, where the picked choice leads (running its effects).
 * - Reaching a battle scene sets up its set battle (see setBattle.ts). It's played with the usual
 *   battle actions, and once it's over "Continue" (continueQuest, which hands a unique quest to
 *   continueUniqueQuest here) goes on to the battle's `next` after a win, or ends the quest after a loss.
 * - Going on to nowhere (null) wins the quest (see uniqueQuestEnd.ts).
 *
 * Which line of a dialogue the player is reading isn't kept in the game: it's only the screen's.
 * (A game saved halfway through a dialogue opens again at its first line.)
 */
import type { AdvanceUniqueQuestAction } from '../../core/actions'
import type { GameState } from '../../core/gameState'
import type { ActiveQuest } from '../../quests/activeQuest'
import { choiceAfterCheck, rollCheck } from './choiceChecks'
import { applyChoice } from './choiceEffects'
import { UNIQUE_QUESTS } from './questBook'
import type { Scene, SceneChoice, SceneId, UniqueQuest } from './questTypes'
import { withSetBattle } from './setBattle'
import { loseUniqueQuest, winUniqueQuest } from './uniqueQuestEnd'

/** Where a scene can lead: each choice's scene (and a checked choice's fail scene), or its one next scene. Null means the quest is won there. */
export const nextScenesOf = (scene: Scene): (SceneId | null)[] => {
  if (scene.kind === 'battle') return [scene.next]
  if (scene.choices && scene.choices.length > 0) return scene.choices.flatMap((choice) => (choice.check ? [choice.next, choice.check.fail.next] : [choice.next]))
  return [scene.next ?? null]
}

/** The written quest a unique quest under way plays, from this book of quests, or undefined. */
export const storyOf = (quest: ActiveQuest, book: Record<string, UniqueQuest> = UNIQUE_QUESTS): UniqueQuest | undefined => {
  const questId = quest.unique?.questId
  return questId !== undefined && Object.hasOwn(book, questId) ? book[questId] : undefined
}

/** The scene a unique quest under way is at, or undefined (not a unique quest, or a scene its story doesn't have). */
export const currentScene = (quest: ActiveQuest, book: Record<string, UniqueQuest> = UNIQUE_QUESTS): Scene | undefined => {
  const story = storyOf(quest, book)
  const sceneId = quest.unique?.scene
  return story && sceneId !== undefined && Object.hasOwn(story.scenes, sceneId) ? story.scenes[sceneId] : undefined
}

/** The quest at this scene, with these notes at its top. A battle scene's set battle starts right away. */
export const enterScene = (quest: ActiveQuest, sceneId: SceneId, notes: string[], state: GameState, book: Record<string, UniqueQuest> = UNIQUE_QUESTS): ActiveQuest => {
  const atScene: ActiveQuest = { ...quest, battle: null, outcome: null, unique: { ...quest.unique!, scene: sceneId, notes } }
  const scene = currentScene(atScene, book)
  return scene?.kind === 'battle' ? withSetBattle(atScene, scene, state) : atScene
}

/**
 * Goes on from the dialogue or event scene the unique quest is at: to where the picked choice
 * leads (after its effects), or to the scene's next one. A choice with a stat check rolls it first
 * (see choiceChecks.ts) and goes its fail way if it fails. Nothing changes if it isn't this quest,
 * a battle is on, or the scene has choices and `choice` isn't one of them.
 */
export const advanceUniqueQuest = (state: GameState, action: AdvanceUniqueQuestAction, book: Record<string, UniqueQuest> = UNIQUE_QUESTS): GameState => {
  const quest = state.activeQuest
  if (!quest?.unique || quest.id !== action.quest || quest.battle) return state
  const scene = currentScene(quest, book)
  if (!scene || scene.kind === 'battle') return state
  const choices = scene.choices ?? []
  if (choices.length === 0) return goToScene(state, quest, scene.next ?? null, [], book)
  // "?? -1" turns a missing choice into one that's never in the list.
  const choice = choices[action.choice ?? -1]
  if (!choice) return state
  const { quest: rolled, choice: outcome, checkLines } = afterAnyCheck(quest, choice, state)
  const picked = applyChoice(rolled, outcome, state.adventurers)
  return goToScene(state, picked.quest, outcome.next, [...checkLines, ...picked.notes], book)
}

/** The choice as it plays out: rolls its stat check, if it has one, with the quest's dice (saving the moved-on seed), and the line saying how it went. */
const afterAnyCheck = (quest: ActiveQuest, choice: SceneChoice, state: GameState): { quest: ActiveQuest; choice: SceneChoice; checkLines: string[] } => {
  if (!choice.check) return { quest, choice, checkLines: [] }
  const roll = rollCheck(choice.check, quest, state.adventurers)
  return { quest: { ...quest, seed: roll.seed }, choice: choiceAfterCheck(choice, roll.passed), checkLines: [roll.line] }
}

/** After a unique quest's set battle (its outcome read): on to the battle scene's next scene after a win, or the quest fails. */
export const continueUniqueQuest = (state: GameState, quest: ActiveQuest, book: Record<string, UniqueQuest> = UNIQUE_QUESTS): GameState => {
  const scene = currentScene(quest, book)
  if (!quest.battle || quest.battle.result === 'fighting' || scene?.kind !== 'battle') return state
  if (quest.battle.result === 'lost') return loseUniqueQuest(state, quest)
  return goToScene(state, { ...quest, battle: null, outcome: null }, scene.next, [], book)
}

/** On to the next scene, or (for null) the quest is won. */
const goToScene = (state: GameState, quest: ActiveQuest, next: SceneId | null, notes: string[], book: Record<string, UniqueQuest>): GameState => {
  if (next === null) return winUniqueQuest(state, quest)
  return { ...state, activeQuest: enterScene(quest, next, notes, state, book) }
}
