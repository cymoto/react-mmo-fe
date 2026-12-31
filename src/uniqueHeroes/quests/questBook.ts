/**
 * Every unique hero's quest, by id, each hero's chain, and which quest each hero offers next.
 *
 * Every quest is its own file in data/ (like data/noelani-1.ts), and the file's name is the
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
import type { UniqueQuest, UniqueQuestData } from './questTypes'

/**
 * Every quest file in data/, by its path ("./data/noelani-1.ts"), as each file's default export.
 * import.meta.glob is a Vite feature (vitest has it too): at build time it finds every file that
 * matches the pattern and imports it. `eager: true` imports them right away (not later, one by
 * one), and `import: 'default'` hands back each file's `export default` (the quest itself).
 */
const QUEST_FILES = import.meta.glob<UniqueQuestData>('./data/*.ts', { eager: true, import: 'default' })

/** The quest id a file's path gives: its name without the folder or ".ts" ("./data/noelani-1.ts" is "noelani-1"). */
export const questIdFromPath = (path: string): string => {
  return path.replace(/^.*\//, '').replace(/\.ts$/, '')
}

/** A book of quests by id, from quest files by path: each quest gets its file's name as its id. */
export const questsFromFiles = (files: Record<string, UniqueQuestData>): Record<string, UniqueQuest> => {
  return Object.fromEntries(
    Object.entries(files).map(([path, data]) => {
      const id = questIdFromPath(path)
      return [id, { ...data, id }]
    }),
  )
}

/** Every unique hero quest, by its id: every file in data/. */
export const UNIQUE_QUESTS: Record<string, UniqueQuest> = questsFromFiles(QUEST_FILES)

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
