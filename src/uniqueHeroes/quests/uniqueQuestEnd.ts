/**
 * The end of a unique hero's quest.
 *
 * Won (the story reached its end): the party comes home like from any quest, with the reward's
 * copper, experience for everyone (the unique hero too) and maybe an item (see quests/comingHome.ts).
 * Then the hero's chain steps on: after its last quest they join you for good (n: "free"),
 * and before that they leave with what they earned and wait for the next one.
 *
 * Lost (a set battle was lost): the unused supplies come home, nothing is paid, and the hero
 * leaves just as they came, so the quest can be tried again from the Quest board (n).
 */
import type { UniqueHeroId } from '../../config/uniqueHeroes'
import type { GameState } from '../../core/gameState'
import { returnAllGear } from '../../gear/armory'
import { findAdventurer, withoutAdventurer } from '../../heroes/adventurers'
import { returnAllItems } from '../../items/inventory'
import type { ActiveQuest, QuestResult } from '../../quests/activeQuest'
import { comeHome, withGaveUp } from '../../quests/comingHome'
import { returnSupplies } from '../../quests/questSupplies'
import { progressOf, withProgress } from '../uniqueHeroes'
import { questChainIds } from './questBook'

/** The quest is won: home with the reward, then on along the hero's chain (joining after the last quest). */
export const winUniqueQuest = (state: GameState, quest: ActiveQuest): GameState => {
  return stepOnInChain(comeHome(state, quest), quest.unique!.heroId)
}

/**
 * One more of the hero's quests is done. After the last of the chain they join: they stay on
 * the roster for good, and the quest's result says so. Before that they leave the roster,
 * kept (with what they earned) in their progress until the next quest of the chain.
 */
export const stepOnInChain = (state: GameState, heroId: UniqueHeroId, chain: readonly string[] = questChainIds(heroId)): GameState => {
  const progress = progressOf(state, heroId)
  const questsDone = progress.questsDone + 1
  const hero = findAdventurer(state.adventurers, heroId)
  if (questsDone >= chain.length) {
    const joined = withProgress(state, heroId, { questsDone, recruited: true, hero: null })
    return { ...joined, questResult: joined.questResult && hero ? { ...joined.questResult, recruitedHero: hero.name } : joined.questResult }
  }
  const waiting = withProgress(state, heroId, { questsDone, recruited: false, hero: hero ?? progress.hero })
  return { ...waiting, adventurers: withoutAdventurer(waiting.adventurers, heroId) }
}

/**
 * The quest is lost: the unused supplies come home, nothing is paid, and the hero leaves the
 * roster as they came (anything handed to them on the way goes back to the stash first).
 * Their progress isn't touched, so the same quest is on the board again.
 */
export const loseUniqueQuest = (state: GameState, quest: ActiveQuest): GameState => {
  const heroId = quest.unique!.heroId
  const restocked = returnSupplies(state, quest.supplies)
  const withoutHero = heroLeaves(restocked, heroId)
  return { ...withoutHero, activeQuest: null, questResult: withGaveUp(failedResult(quest), quest) }
}

/** The hero leaves the roster, giving back any armory gear and items they were handed on the quest. */
const heroLeaves = (state: GameState, heroId: string): GameState => {
  const hero = findAdventurer(state.adventurers, heroId)
  if (!hero) return state
  const handedBack = returnAllItems(returnAllGear(state, hero), heroId)
  return { ...handedBack, adventurers: withoutAdventurer(handedBack.adventurers, heroId) }
}

/** What the board says about a lost unique quest: it paid nothing, and who fell if their fall lost it (the hero, or your own character). */
const failedResult = (quest: ActiveQuest): QuestResult => {
  const fallen = quest.battle?.units.find((unit) => unit.mustSurvive && unit.hp <= 0)
  return { name: quest.name, cameHome: false, copper: 0, experience: 0, loot: null, helpedVillage: null, clearedCamp: null, fallenHero: fallen?.name ?? null, unlockedTown: null }
}
