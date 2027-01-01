/**
 * The shape of a quest under way, and of how the last quest went, plus a few
 * small questions about a quest (who's on it, has everyone fallen).
 *
 * Both shapes are plain data (no classes, no functions inside), so they save
 * with the game as JSON. The rules that move a quest along live in the files
 * named after each stage: questStart.ts, eventStop.ts, questChoices.ts,
 * questContinue.ts, battleStop.ts and comingHome.ts. questRun.ts gathers them
 * in one place for the rest of the game.
 */
import type { Battle } from '../battle/battleState'
import type { GameState } from '../core/gameState'
import type { GearId } from '../gear/gear'
import type { Supplies } from '../map/resources'
import type { QuestReward } from './questBoard'
import type { StoryRun } from './story/context'
import type { ComposedEvent } from './story/types'
import type { AidCargo, AidRun } from './aid/aidQuest'
import type { UniqueQuestRun } from '../uniqueHeroes/quests/questTypes'
import type { ResourceKind } from '../map/resources'

/** A quest under way. It's plain data and saves with the game. */
export interface ActiveQuest extends StoryRun {
  id: string
  name: string
  villain: string
  place: string
  /** How many stops the quest has, and how many are behind you. */
  stops: number
  stopsDone: number
  reward: QuestReward
  /** The quest's dice seed, moved on after every roll. */
  seed: number
  /** The twin groups met so far, so a scene doesn't come up twice. */
  usedGroups: string[]
  /** Where the last stop was, so the next one is likely somewhere else. */
  lastLocation: string | null
  /** The event at the current stop. At the battle stop it's still the last event, but the screen shows the battle instead. */
  event: ComposedEvent
  /** The grid battle at a battle stop, or null at an event stop. */
  battle: Battle | null
  /** What happened after your choice (or how the battle went), or null while it's still going. */
  outcome: string[] | null
  /** The supplies the party took from the kingdom (see questSupplies.ts). What's left goes back when the quest ends. */
  supplies: Supplies
  /** The village whose road's bandit camp this quest clears, or null (see map/raids/banditCamps.ts). */
  clearsCamp: string | null
  /** How tough the enemies are, from the quest's offer (see battle/challengeRating.ts). */
  challengeRating: number
  /** For an aid quest (see aid/aidQuest.ts): the cargo, the route's stops, the ships and the sea fight. Left out on any other quest. */
  aid?: AidRun
  /** The locked town winning this quest opens, from the quest's offer (see map/townUnlocks.ts). Left out on a quest that opens none. */
  unlocks?: string
  /**
   * For a unique hero's quest (see src/uniqueHeroes/quests/): whose it is and the scene it's at.
   * Its scenes are set, not rolled, so `event` is an empty stand-in. Left out on any other quest.
   */
  unique?: UniqueQuestRun
  // An expedition's run (ActiveQuest.expedition) comes from StoryRun: see expeditions/expeditionTypes.ts. Left out on any other quest.
}

/**
 * A quest between stops: everything but the event, because the next event
 * hasn't been picked yet. ("Omit" is TypeScript for "this type minus these fields".)
 */
export type QuestBetweenStops = Omit<ActiveQuest, 'event'>

/** How the last quest went, shown once on the quest board. */
export interface QuestResult {
  name: string
  /** False when everyone fell, and then nothing is paid. */
  cameHome: boolean
  copper: number
  /** Experience each party member got. */
  experience: number
  /** An armory item that went into the stash, or null. */
  loot: GearId | null
  /** The village made grateful because the party helped travellers on the road, or null. */
  helpedVillage: string | null
  /** The village whose road the party cleared of bandits, or null. */
  clearedCamp: string | null
  /** The name of your own character when their fall failed the quest, or null (see questFailed). */
  fallenHero: string | null
  /**
   * The town the won quest opened, like "Ashford" or "the port town", or null (see map/townUnlocks.ts).
   * Optional, so a result written without it (in a test, say) reads as none.
   */
  unlockedTown?: string | null
  /** For an aid quest that came home: the kingdom helped and what reached it. Optional; left out on any other quest. */
  aidDelivered?: { kingdom: string; cargo: AidCargo } | null
  /** True when an aid quest failed (a battle lost, or the cargo gone), so the result says the aid was lost. Optional; missing reads as false. */
  aidLost?: boolean
  /** True when the quest failed because you gave up its battle (see battle/turns/giveUp.ts). Optional; missing reads as false. */
  gaveUp?: boolean
  /** The unique hero who joined you because this quest was won, like "Noelani" (see src/uniqueHeroes/). Optional; missing reads as nobody. */
  recruitedHero?: string | null
  /** For an expedition that came home: the resource and how much of it reached the kingdom (copper as money). Optional; left out on any other quest, null when the trip failed. */
  expeditionHaul?: { resource: ResourceKind; amount: number } | null
}

/** True when this adventurer is away on the quest under way. */
export const isOnQuest = (state: GameState, adventurerId: string): boolean => {
  // "?." gives undefined when there's no quest, and "?? false" turns that into false.
  return state.activeQuest?.party.includes(adventurerId) ?? false
}

/** True when every party member is down to 0 HP. */
export const everyoneFell = (run: StoryRun): boolean => {
  return run.party.every((id) => (run.hp[id] ?? 0) <= 0)
}

/** True when your own character (by id; null when you have none yet) is on this quest and down to 0 HP. */
export const playerHeroFell = (run: StoryRun, playerHeroId: string | null): boolean => {
  return playerHeroId !== null && run.party.includes(playerHeroId) && (run.hp[playerHeroId] ?? 0) <= 0
}

/** The quest has failed: the whole party fell, or your own character did (they must come home). */
export const questFailed = (run: StoryRun, playerHeroId: string | null): boolean => {
  return everyoneFell(run) || playerHeroFell(run, playerHeroId)
}

/** Just the parts of a quest that story effects can change (see StoryRun in story/context.ts). */
export const storyRunOf = (quest: StoryRun): StoryRun => {
  const { party, hp, statBonus, tags, nextFight, supplies, reward, expedition } = quest
  const run = { party, hp, statBonus, tags, nextFight, supplies, reward }
  // Only an expedition has the field at all.
  return expedition ? { ...run, expedition } : run
}
