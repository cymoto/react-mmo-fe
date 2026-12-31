/**
 * Unique heroes (n): characters with their own look, gear and abilities, and their own set
 * quests with dialogue. Their numbers are in src/config/uniqueHeroes.ts. The first is Noelani.
 *
 * How one joins you:
 * 1. Their next quest is on the Quest board from the start (see quests/questBook.ts).
 * 2. On it they go along with the heroes you pick, as a guest: for the length of the quest
 *    they're on the roster like anyone else, so you control them in its battles.
 * 3. If the quest fails, they leave again, just as they were, and the quest can be tried again.
 *    If it's won, the next quest of their chain comes up, and they wait (with the experience
 *    they earned) until it starts.
 * 4. Winning the last quest of the chain makes them join, for free. They take no roster slot
 *    and can't be dismissed (see heroes/inn.ts). After that they level up and go on quests like any hero.
 *
 * Each unique hero's adventurer id is their unique hero id ('noelani'), so it never clashes
 * with a hired adventurer's ("a1", "a2"...), and their battle unit carries `uniqueHeroId` too,
 * so combat can find their abilities (see heroUnit.ts).
 *
 * The folders beside this file:
 *   quests/   their quests: the story data, starting one, the scenes, the set battles, the end
 */
import { UNIQUE_HEROES, type UniqueHeroId } from '../config/uniqueHeroes'
import type { GameState } from '../core/gameState'
import { newAdventurer, type Adventurer } from '../heroes/adventurers'

/** How far one unique hero has got (GameState.uniqueHeroes). Plain data, so it saves with the game. */
export interface UniqueHeroProgress {
  /** How many of their quests (their chain: their quest files in step order, see quests/questBook.ts) have been won. */
  questsDone: number
  /** True once they've joined: they're then on the roster for good. */
  recruited: boolean
  /**
   * The hero as they were when their last quest ended, kept between the quests of their chain
   * (with the experience they earned), or null before their first quest and once they've joined.
   */
  hero: Adventurer | null
}

/** Nothing done yet: how every unique hero starts. */
const NOT_MET: UniqueHeroProgress = { questsDone: 0, recruited: false, hero: null }

/** How far this unique hero has got. An older save, or a hero not met yet, reads as nothing done. */
export const progressOf = (state: GameState, heroId: UniqueHeroId): UniqueHeroProgress => {
  return state.uniqueHeroes?.[heroId] ?? NOT_MET
}

/** The game with this unique hero's progress saved. */
export const withProgress = (state: GameState, heroId: UniqueHeroId, progress: UniqueHeroProgress): GameState => {
  return { ...state, uniqueHeroes: { ...state.uniqueHeroes, [heroId]: progress } }
}

/** True once this unique hero has joined you. */
export const isRecruited = (state: GameState, heroId: UniqueHeroId): boolean => {
  return progressOf(state, heroId).recruited
}

/** True for a unique hero's adventurer (one marked with a unique hero id). */
export const isUniqueHero = (adventurer: Adventurer): boolean => {
  return adventurer.uniqueHeroId !== undefined
}

/** A unique hero as a fresh level 1 adventurer, from their config: their name, stats and look, marked with their id. */
export const newUniqueAdventurer = (heroId: UniqueHeroId): Adventurer => {
  const hero = UNIQUE_HEROES[heroId]
  return { ...newAdventurer(heroId, hero.name, { ...hero.stats }, { ...hero.look }), uniqueHeroId: heroId }
}
