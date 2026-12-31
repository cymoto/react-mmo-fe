/**
 * Every unique hero's quest, by id, each hero's chain, and which quest each hero offers next.
 *
 * Every quest is its own JSON file in data/ (like data/noelani-1.json), and the file's name is the
 * quest's id. They're all picked up by themselves: a new file there is a new quest, with no list
 * to add it to. Each quest says whose it is (`heroId`) and where it comes in their chain (`step`:
 * 1, 2, 3...), so the chain is simply that hero's quests in step order.
 *
 * A unique hero offers the quests of their chain one at a time, in order, until they've joined. The next one is always on the Quest board
 * (n: "on the Quest board from the start"); nothing about it is rolled, so it isn't kept in
 * the board's saved list: the board works it out from the hero's progress each time.
 */
import { UNIQUE_HERO_IDS, type UniqueHeroId } from '../../config/uniqueHeroes'
import type { GameState } from '../../core/gameState'
import { progressOf } from '../uniqueHeroes'
import { readQuestFiles } from './questFiles'
import type { UniqueQuest } from './questTypes'

/**
 * Every quest file in data/, by its path ("./data/noelani-1.json"), as its parsed JSON.
 * import.meta.glob is a Vite feature (vitest has it too): at build time it finds every file that
 * matches the patterns and imports it. `eager: true` imports them right away (not later, one by
 * one), and `import: 'default'` hands back each file's whole JSON. The "!" pattern leaves out
 * the schema file that sits beside them (it describes the files; it isn't a quest).
 */
const QUEST_FILES = import.meta.glob<unknown>(['./data/*.json', '!./data/*.schema.json'], { eager: true, import: 'default' })

/** The quest files read and checked (see questFiles.ts): the quests, and the shape mistakes of any file left out. */
const READ_FILES = readQuestFiles(QUEST_FILES)

/** Every unique hero quest, by its id: every file in data/ of the right shape. */
export const UNIQUE_QUESTS: Record<string, UniqueQuest> = READ_FILES.quests

/**
 * The shape mistakes in the quest files, one plain line each naming the file and the place in it
 * (none: an empty list). tests/questContent.test.ts fails with these. A file with mistakes is left
 * out of the game, so the game still runs while it's being fixed.
 */
export const QUEST_FILE_PROBLEMS: readonly string[] = READ_FILES.problems

// While writing a quest with `npm run dev` running, a file left out says why in the browser's console (F12).
if (QUEST_FILE_PROBLEMS.length > 0) console.error(`Unique hero quest files left out:\n${QUEST_FILE_PROBLEMS.join('\n')}`)

/** The hero's chain: their quests in this book, in step order (1 first). */
export const questChainOf = (heroId: UniqueHeroId, book: Record<string, UniqueQuest> = UNIQUE_QUESTS): UniqueQuest[] => {
  return Object.values(book)
    .filter((quest) => quest.heroId === heroId)
    .sort((a, b) => a.step - b.step)
}

/** The ids of the hero's chain, in order, like ["noelani-1", "noelani-2"]. */
export const questChainIds = (heroId: UniqueHeroId, book: Record<string, UniqueQuest> = UNIQUE_QUESTS): string[] => {
  return questChainOf(heroId, book).map((quest) => quest.id)
}

/** The quest with this id, or undefined. */
export const uniqueQuestById = (questId: string): UniqueQuest | undefined => {
  // Object.hasOwn so an id like "toString" (from a saved game or a sent action) finds nothing.
  return Object.hasOwn(UNIQUE_QUESTS, questId) ? UNIQUE_QUESTS[questId] : undefined
}

/** The unique hero's next quest: the first of their chain not won yet, or null once they've joined (or the chain is done). */
export const nextQuestFor = (state: GameState, heroId: UniqueHeroId): UniqueQuest | null => {
  const progress = progressOf(state, heroId)
  if (progress.recruited) return null
  return questChainOf(heroId)[progress.questsDone] ?? null
}

/** Each unique hero's next quest, in the config's order, for the Quest board. */
export const uniqueQuestsOnOffer = (state: GameState): UniqueQuest[] => {
  return UNIQUE_HERO_IDS.map((heroId) => nextQuestFor(state, heroId)).filter((quest): quest is UniqueQuest => quest !== null)
}
