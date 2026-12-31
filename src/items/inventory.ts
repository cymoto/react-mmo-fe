/**
 * What each hero carries (Adventurer.items): giving them an item from the item stash in
 * the Barracks, and taking one back, one at a time. A hero can carry as many as you
 * like (n: "no limit to how many items unit carries").
 *
 * A hero who's away can't be handed anything, or have anything taken back: on a quest
 * they aren't at home, and a captain at sea is out on their ship. (This also keeps what
 * a hero carries in step with their battle unit while they fight; see afterBattle.ts.)
 *
 * Every rule takes the game state and gives back a new one, never changing the old one.
 */
import type { GiveItemAction, TakeItemAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { findAdventurer, saveAdventurer, type Adventurer } from '../heroes/adventurers'
import { isAtSea } from '../port/captains'
import { isOnQuest } from '../quests/activeQuest'
import { isAwayScouting } from '../quests/expeditions/scouting/scoutingBusy'
import { bagLines, countOf, isItemId, withMore, withOneLess, type ItemId } from './items'

/** Gives the hero one item from the item stash. Nothing changes with none spare, a made-up item, or a hero who's away. */
export const giveItem = (state: GameState, action: GiveItemAction): GameState => {
  const hero = heroWhoCanSwap(state, action.adventurer, action.item)
  if (!hero || !isItemId(action.item) || countOf(state.itemStash, action.item) <= 0) return state
  const loaded = { ...hero, items: withMore(hero.items, action.item) }
  return { ...saveAdventurer(state, loaded), itemStash: withOneLess(state.itemStash, action.item) }
}

/** Takes one item the hero carries back into the item stash. Nothing changes if they carry none, or are away. */
export const takeItem = (state: GameState, action: TakeItemAction): GameState => {
  const hero = heroWhoCanSwap(state, action.adventurer, action.item)
  if (!hero || !isItemId(action.item) || carryingCount(hero, action.item) <= 0) return state
  const unloaded = { ...hero, items: withOneLess(hero.items, action.item) }
  return { ...saveAdventurer(state, unloaded), itemStash: withMore(state.itemStash, action.item) }
}

/** The hero, if they're on the roster, the item is real, and they're here to swap items with (see whyCantChangeItems). */
const heroWhoCanSwap = (state: GameState, heroId: string, item: unknown): Adventurer | undefined => {
  const hero = findAdventurer(state.adventurers, heroId)
  return hero && isItemId(item) && whyCantChangeItems(state, hero) === null ? hero : undefined
}

/** Why the hero can't be given items or have them taken back right now, or null when they can. */
export const whyCantChangeItems = (state: GameState, hero: Adventurer): string | null => {
  if (isOnQuest(state, hero.id)) return 'Away on a quest'
  if (isAwayScouting(state, hero.id)) return 'Away scouting'
  if (isAtSea(state, hero.id)) return 'At sea, captaining a ship'
  return null
}

/** How many of the item the hero carries. */
export const carryingCount = (hero: Adventurer, item: ItemId): number => {
  return countOf(hero.items, item)
}

/** How many of one item are spare in the item stash, and how many the heroes carry between them (the Bazaar shows this). */
export const itemCounts = (state: GameState, item: ItemId): { spare: number; carried: number } => {
  const carried = state.adventurers.reduce((total, hero) => total + carryingCount(hero, item), 0)
  return { spare: countOf(state.itemStash, item), carried }
}

/** Everything the hero with this id carries back in the item stash, and their bag emptied (when they leave the roster). */
export const returnAllItems = (state: GameState, heroId: string): GameState => {
  const hero = findAdventurer(state.adventurers, heroId)
  if (!hero) return state
  const stash = bagLines(hero.items).reduce((bag, line) => withMore(bag, line.item, line.count), state.itemStash)
  return { ...saveAdventurer(state, { ...hero, items: {} }), itemStash: stash }
}
