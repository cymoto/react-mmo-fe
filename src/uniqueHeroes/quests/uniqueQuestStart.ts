/**
 * Starting a unique hero's quest from the Quest board (see questBook.ts for which one is on it).
 *
 * It starts much like any quest (see quests/questStart.ts): the party you picked (at most
 * MAX_PARTY) and your own character go, at full HP, with all the kingdom's supplies. On top
 * of them the unique hero goes too, as a guest: they join the roster for the length of the
 * quest (as they were after their last quest of the chain, or fresh from the config the first time),
 * so you control them in its battles. Then the quest's first scene is set up.
 */
import type { StartUniqueQuestAction } from '../../core/actions'
import type { GameState } from '../../core/gameState'
import { UNIQUE_HEROES } from '../../config/uniqueHeroes'
import { findAdventurer } from '../../heroes/adventurers'
import type { ActiveQuest } from '../../quests/activeQuest'
import type { QuestOffer } from '../../quests/questBoard'
import { isValidParty, partyWithYou, questAtTheGate } from '../../quests/questStart'
import { takeSuppliesForQuest } from '../../quests/questSupplies'
import type { ComposedEvent } from '../../quests/story/types'
import { newUniqueAdventurer, progressOf } from '../uniqueHeroes'
import { UNIQUE_QUESTS } from './questBook'
import { enterScene } from './questScenes'
import type { UniqueQuest } from './questTypes'

/**
 * A unique quest's scenes are set, not rolled, so it has no story event: this empty one
 * stands in for ActiveQuest.event (it has no choices, so a usual pickChoice does nothing on it).
 */
export const NO_EVENT: ComposedEvent = { piece: '', group: '', location: '', title: '', text: '', sceneTags: [], choices: [], setup: '', aftermath: '' }

/**
 * Starts a unique hero's quest with the picked adventurers, your own character and the hero,
 * and sets up its first scene. Nothing changes if a quest is already under way, it isn't the
 * hero's next quest (or they've joined already), or the picked party isn't valid (see isValidParty;
 * nobody picked is fine, since the hero goes anyway).
 */
export const startUniqueQuest = (state: GameState, action: StartUniqueQuestAction, book: Record<string, UniqueQuest> = UNIQUE_QUESTS): GameState => {
  const story = Object.hasOwn(book, action.quest) ? book[action.quest] : undefined
  if (state.activeQuest || !story || !isNextInChain(state, story) || !isPickable(state, action.party)) return state
  const hero = progressOf(state, story.heroId).hero ?? newUniqueAdventurer(story.heroId)
  // She can't already be on the roster (that would be twice): only after she's joined, and then her quests are done.
  if (findAdventurer(state.adventurers, hero.id)) return state

  const withHero: GameState = { ...state, adventurers: [...state.adventurers, hero] }
  const party = withHeroSecond(partyWithYou(withHero, action.party), hero.id, state.playerHeroId)
  const { state: taken, supplies } = takeSuppliesForQuest(withHero)
  const atTheGate: ActiveQuest = { ...questAtTheGate(withHero, boardOfferFor(story), party, supplies), event: NO_EVENT, unique: { heroId: story.heroId, questId: story.id, scene: story.start, notes: [] } }
  return { ...taken, activeQuest: enterScene(atTheGate, story.start, [], taken, book), questResult: null }
}

/** True when this is the hero's next quest: they haven't joined, and it's the next one on their chain. */
const isNextInChain = (state: GameState, story: UniqueQuest): boolean => {
  const progress = progressOf(state, story.heroId)
  return !progress.recruited && UNIQUE_HEROES[story.heroId].questChain[progress.questsDone] === story.id
}

/** Nobody picked (the hero goes anyway), or a valid party (see isValidParty in quests/questStart.ts). */
const isPickable = (state: GameState, picked: readonly string[]): boolean => {
  return picked.length === 0 || isValidParty(state, picked)
}

/** The party with the hero second: right after your own character when they lead it, otherwise first. */
const withHeroSecond = (party: readonly string[], heroId: string, playerHeroId: string | null): string[] => {
  if (playerHeroId !== null && party[0] === playerHeroId) return [party[0], heroId, ...party.slice(1)]
  return [heroId, ...party]
}

/** The written quest as a board offer, the shape a quest starts from (see questAtTheGate). It has no villain until a battle names one. */
const boardOfferFor = (story: UniqueQuest): QuestOffer => {
  return {
    id: story.id,
    name: story.name,
    villain: '',
    place: story.place,
    // Its scenes aren't counted as stops: the screen shows the scene instead.
    stops: 1,
    seed: story.seed,
    reward: { ...story.reward },
    clearsCamp: null,
    challengeRating: story.challengeRating,
  }
}
