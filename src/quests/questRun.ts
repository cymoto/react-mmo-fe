/**
 * Playing a quest: start it with a party, make a choice at each stop, and come home.
 *
 * A quest is a few stops in a row. Each stop but the last is one random
 * story event: you pick a choice, read what happened, then continue. The
 * last stop is a grid battle against the quest's villain (see battleStop.ts).
 * After it the party comes home with the reward, unless everyone has fallen.
 *
 * Every roll on a quest uses the quest's own seeded dice, and the dice's
 * seed is saved in the quest after each step.
 */
import type { ContinueQuestAction, PickChoiceAction, StartQuestAction } from '../core/actions'
import { findAdventurer, replaceAdventurer } from '../heroes/adventurers'
import type { Battle } from '../battle/battleState'
import { isBattleStop, withBattle } from './battleStop'
import type { GameState } from '../core/gameState'
import { GEAR_IDS, type GearId } from '../gear/gear'
import { addExperience } from '../heroes/levels'
import type { QuestOffer, QuestReward } from './questBoard'
import { SeededDice } from '../core/random'
import { maxHp } from '../heroes/stats'
import { composeEvent } from './story/composeEvent'
import { checkCondition } from './story/conditions'
import { copyRun, emptyNextFight, type StoryContext, type StoryRun } from './story/context'
import { choiceOdds, type ChoiceOdds } from './story/odds'
import { runSteps } from './story/effects'
import { partyWords } from './story/party'
import { groupOf, pickEvent } from './story/pickEvent'
import { locationsFor, pickLocation } from './story/pickLocation'
import { STORY } from './story/library'
import type { ComposedEvent, StoryEvent, StoryLibrary } from './story/types'
import { MAX_PARTY, LOOT_CHANCE } from '../config/quests'
import type { Supplies } from '../map/resources'
import { BADLY_HURT_SHARE, HELPED_TRAVELLERS_TAG } from '../config/quests'
import { moodStartLine, withMood } from '../map/villageMoods'
import { addMapLog, findVillage, replaceVillage } from '../map/worldMap'
import { clearedCamp } from '../map/banditCamps'
import { returnSupplies, takeSuppliesForQuest } from './questSupplies'

// These numbers live in the config files (src/config/), so they're easy to change.
export { MAX_PARTY, LOOT_CHANCE }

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
  /** The village whose road's bandit camp this quest clears, or null (see map/banditCamps.ts). */
  clearsCamp: string | null
}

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
}

/** True when this adventurer is away on the quest under way. */
export function isOnQuest(state: GameState, adventurerId: string): boolean {
  return state.activeQuest?.party.includes(adventurerId) ?? false
}

/**
 * Starts a quest from the board with the picked adventurers, and sets up the first stop.
 * Nothing changes if a quest is already under way, the quest isn't on the board,
 * or the party is empty, too big, has someone twice or someone not hired.
 */
export function startQuest(state: GameState, action: StartQuestAction, library: StoryLibrary = STORY): GameState {
  const offer = state.questOffers.find((quest) => quest.id === action.offer)
  if (state.activeQuest || !offer || !isValidParty(state, action.party)) return state

  const { state: emptied, supplies } = takeSuppliesForQuest(state)
  const quest = nextStop({ ...newQuest(state, offer, action.party), supplies }, state, library)
  return {
    ...emptied,
    activeQuest: quest,
    questOffers: state.questOffers.filter((other) => other.id !== offer.id),
    questResult: null,
  }
}

function isValidParty(state: GameState, party: readonly string[]): boolean {
  const allDifferent = new Set(party).size === party.length
  const allHired = party.every((id) => findAdventurer(state.adventurers, id))
  return party.length >= 1 && party.length <= MAX_PARTY && allDifferent && allHired
}

/** The quest before its first stop: the party at full HP, nothing met yet. */
function newQuest(state: GameState, offer: QuestOffer, party: readonly string[]): Omit<ActiveQuest, 'event' | 'supplies'> {
  const hp: Record<string, number> = {}
  for (const id of party) {
    const adventurer = findAdventurer(state.adventurers, id)!
    hp[id] = maxHp(adventurer.stats, adventurer.level)
  }
  return {
    id: offer.id,
    name: offer.name,
    villain: offer.villain,
    place: offer.place,
    stops: offer.stops,
    stopsDone: 0,
    reward: offer.reward,
    seed: offer.seed,
    clearsCamp: offer.clearsCamp,
    party: [...party],
    hp,
    statBonus: {},
    tags: [],
    nextFight: emptyNextFight(),
    usedGroups: [],
    lastLocation: null,
    battle: null,
    outcome: null,
  }
}

/** Runs the picked choice and keeps what happened, ready for "Continue". */
export function pickChoice(state: GameState, action: PickChoiceAction): GameState {
  const quest = state.activeQuest
  if (!quest || quest.id !== action.quest || quest.outcome !== null || quest.battle) return state
  const choice = quest.event.choices[action.choice]
  if (!choice) return state

  const ctx = storyContext(quest, state)
  runSteps(choice.chosen ?? [], ctx)
  // After what the choice did: who's badly hurt, then the event's aftermath line as the party moves on.
  const outcome = [...ctx.lines, ...hurtNotes(ctx.run, state), ...(quest.event.aftermath ? [quest.event.aftermath] : [])]
  return { ...state, activeQuest: { ...quest, ...ctx.run, seed: ctx.dice.seed, outcome } }
}

/** "Mira is badly hurt." for each party member still standing with a quarter of their HP or less. */
function hurtNotes(run: StoryRun, state: GameState): string[] {
  return run.party.flatMap((id) => {
    const adventurer = findAdventurer(state.adventurers, id)
    const hp = run.hp[id] ?? 0
    const badly = adventurer && hp > 0 && hp <= maxHp(adventurer.stats, adventurer.level) * BADLY_HURT_SHARE
    return badly ? [`${adventurer.name} is badly hurt.`] : []
  })
}

/** After a choice: on to the next stop, or home after the last one. */
export function continueQuest(state: GameState, action: ContinueQuestAction, library: StoryLibrary = STORY): GameState {
  const quest = state.activeQuest
  if (!quest || quest.id !== action.quest || quest.outcome === null) return state

  const stopsDone = quest.stopsDone + 1
  if (stopsDone >= quest.stops || everyoneFell(quest)) return comeHome(state, quest)
  const leaving = { ...quest, stopsDone, outcome: null, battle: null }
  if (isBattleStop(stopsDone, quest.stops)) return { ...state, activeQuest: withBattle(leaving, state.adventurers, library) }
  return { ...state, activeQuest: nextStop(leaving, state, library) }
}

function everyoneFell(quest: StoryRun): boolean {
  return quest.party.every((id) => (quest.hp[id] ?? 0) <= 0)
}

/**
 * Sets up the next stop: picks an event the party can meet, picks where it happens,
 * fills in its words, and keeps only the choices the party can take.
 */
function nextStop(quest: Omit<ActiveQuest, 'event'>, state: GameState, library: StoryLibrary): ActiveQuest {
  const ctx = storyContext(quest, state)
  const pool = library.events.filter((event) => canMeet(event, ctx, library))
  const usedGroups = freshGroupsLeft(pool, quest.usedGroups) ? quest.usedGroups : []
  const piece = pickEvent(pool, usedGroups, villainTagsOf(quest, library), ctx.dice)!
  const location = pickLocation(piece, library.locations, quest.lastLocation, ctx.dice)!
  const composed = composeEvent(piece, location, library.rules, { ...ctx.words, ...partyWords(ctx) }, ctx.dice)
  const event = { ...composed, choices: composed.choices.filter((c) => !c.requires || checkCondition(c.requires, ctx)) }
  return {
    ...quest,
    event,
    usedGroups: [...usedGroups, event.group],
    lastLocation: location.id,
    seed: ctx.dice.seed,
  }
}

/** True while some event's scene hasn't been met yet. Once every one has, scenes start repeating. */
function freshGroupsLeft(pool: readonly StoryEvent[], usedGroups: readonly string[]): boolean {
  return pool.some((event) => !usedGroups.includes(groupOf(event)))
}

/** The event is on, its "requires" (if any) holds for this party, and it fits some location. */
function canMeet(event: StoryEvent, ctx: StoryContext, library: StoryLibrary): boolean {
  if (event.weight <= 0) return false
  if (event.requires && !checkCondition(event.requires, ctx)) return false
  return locationsFor(event, library.locations).length > 0
}

function villainTagsOf(quest: Omit<ActiveQuest, 'event'>, library: StoryLibrary): string[] {
  return library.villainTags[quest.villain] ?? []
}

/** A working context for the quest: a copy of its run, its dice, and its words. */
function storyContext(quest: Omit<ActiveQuest, 'event'>, state: GameState): StoryContext {
  return {
    run: copyRun(runOf(quest)),
    roster: state.adventurers,
    dice: new SeededDice(quest.seed),
    lines: [],
    words: { place: quest.place, villain: quest.villain },
  }
}

/**
 * The success chance of one of the current event's choices, and why (see story/odds.ts),
 * for the screen to show beside it. Null when the choice always goes the same way.
 */
export function choiceOddsAt(state: GameState, choiceIndex: number): ChoiceOdds | null {
  const quest = state.activeQuest
  const choice = quest?.event.choices[choiceIndex]
  return quest && choice ? choiceOdds(choice, storyContext(quest, state)) : null
}

/** Just the parts of a quest that story effects change. */
function runOf(quest: StoryRun): StoryRun {
  const { party, hp, statBonus, tags, nextFight, supplies, reward } = quest
  return { party, hp, statBonus, tags, nextFight, supplies, reward }
}

/**
 * The quest is over. If anyone is still standing, pay the reward, give each party
 * member the experience, and maybe add an item to the stash. If everyone fell, nothing.
 */
function comeHome(state: GameState, quest: ActiveQuest): GameState {
  // Unused supplies come back to the kingdom whether the quest was won or lost.
  const restocked = returnSupplies(state, quest.supplies)
  if (everyoneFell(quest)) {
    const result: QuestResult = { name: quest.name, cameHome: false, copper: 0, experience: 0, loot: null, helpedVillage: null, clearedCamp: null }
    return { ...restocked, activeQuest: null, questResult: result }
  }

  const dice = new SeededDice(quest.seed)
  const loot = rollLoot(dice)
  const thanked = quest.tags.includes(HELPED_TRAVELLERS_TAG) ? thankedVillage(restocked, dice) : null
  const afterThanks = thanked ? thanked.map : restocked.map
  const camp = quest.clearsCamp ? findVillage(afterThanks, quest.clearsCamp) : undefined
  const map = camp ? addMapLog(replaceVillage(afterThanks, clearedCamp(camp)), `Your party cleared the bandit camp on the road to ${camp.name}.`) : afterThanks
  const result: QuestResult = { name: quest.name, cameHome: true, ...quest.reward, loot, helpedVillage: thanked?.name ?? null, clearedCamp: camp?.name ?? null }
  return {
    ...restocked,
    map,
    copper: state.copper + quest.reward.copper,
    adventurers: giveExperience(state.adventurers, quest.party, quest.reward.experience),
    stash: loot ? [...state.stash, loot] : state.stash,
    activeQuest: null,
    questResult: result,
  }
}

/** The party helped travellers, so word reaches a village (picked at random), which turns grateful. */
function thankedVillage(state: GameState, dice: SeededDice): { name: string; map: GameState['map'] } {
  const village = dice.pickFrom(state.map.villages)
  const grateful = withMood(village, 'grateful', state.map.clock)
  const map = addMapLog(replaceVillage(state.map, grateful), moodStartLine(village, 'grateful'))
  return { name: village.name, map }
}

/** Half the time, one random armory item. */
function rollLoot(dice: SeededDice): GearId | null {
  if (dice.next() >= LOOT_CHANCE) return null
  return dice.pickFrom(GEAR_IDS)
}

function giveExperience(roster: GameState['adventurers'], party: readonly string[], amount: number) {
  let result = roster
  for (const id of party) {
    const adventurer = findAdventurer(result, id)
    if (adventurer) result = replaceAdventurer(result, addExperience(adventurer, amount))
  }
  return result
}
