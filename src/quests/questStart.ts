/**
 * Starting a quest: the player picks a quest from the board and a party to send.
 *
 * The party sets off at full HP with all the kingdom's supplies, the quest
 * leaves the board, and its first stop is set up (see eventStop.ts).
 */
import type { StartQuestAction } from '../core/actions'
import { captainOf } from '../port/captains'
import type { GameState } from '../core/gameState'
import { MAX_PARTY } from '../config/quests'
import { findAdventurer, type Adventurer } from '../heroes/adventurers'
import { heroMaxHp } from '../gear/gear'
import type { Supplies } from '../map/resources'
import { isVillageOpen } from '../map/townUnlocks'
import type { QuestBetweenStops } from './activeQuest'
import { setUpEventStop } from './eventStop'
import type { QuestOffer } from './questBoard'
import { takeSuppliesForQuest } from './questSupplies'
import { aidStartBlock, takeAidCargo } from './aid/aidStart'
import type { AidRun } from './aid/aidQuest'
import { emptyNextFight } from './story/context'
import { isHeroBusyScouting } from './expeditions/scouting/scoutingBusy'
import { STORY } from './story/library'
import type { StoryLibrary } from './story/types'

/**
 * Starts a quest from the board with the picked adventurers (and your own character,
 * who always goes), and sets up the first stop.
 * Nothing changes if a quest is already under way, the quest isn't on the board, it
 * starts at a locked village, it's an aid quest that can't start yet (see aid/aidStart.ts),
 * or the party is empty, too big, has someone twice or someone not hired.
 * An aid quest's cargo (and ships, by sea) leave the kingdom first; then the party takes the rest of the supplies.
 */
export const startQuest = (state: GameState, action: StartQuestAction, library: StoryLibrary = STORY): GameState => {
  const offer = state.questOffers.find((quest) => quest.id === action.offer)
  if (state.activeQuest || !offer || !isValidParty(state, action.party) || startsInLockedVillage(state, offer)) return state
  if (offer.aid && aidStartBlock(state, offer.aid) !== null) return state

  const party = partyWithYou(state, action.party)
  const { state: cargoTaken, run } = offer.aid ? takeAidCargo(state, offer.aid) : { state, run: undefined }
  const { state: kingdomWithoutSupplies, supplies } = takeSuppliesForQuest(cargoTaken)
  // Every quest's first stop is an event (aid quests too: see AID_STOP_PLANS in config/aidQuests.ts).
  const firstStop = setUpEventStop(questAtTheGate(state, offer, party, supplies, run), state, library)
  return {
    ...kingdomWithoutSupplies,
    activeQuest: firstStop,
    questOffers: state.questOffers.filter((other) => other.id !== offer.id),
    // A new quest hides the last quest's result message.
    questResult: null,
  }
}

/** True for a quest that starts at a village that is still locked (a camp quest on a locked village's road; see map/townUnlocks.ts). */
const startsInLockedVillage = (state: GameState, offer: QuestOffer): boolean => {
  return offer.clearsCamp !== null && !isVillageOpen(state.map, offer.clearsCamp)
}

/**
 * True for a picked party of different, hired adventurers, with at most MAX_PARTY
 * of them besides your own character, and at least one going in all (you count).
 * A ship's captain can't go, wherever the ship is (see port/captains.ts): take them off it first.
 * Nor can a hero away with a scouting party, or worn out from a failed one (see expeditions/scouting/scoutingBusy.ts).
 */
export const isValidParty = (state: GameState, picked: readonly string[]): boolean => {
  // A Set keeps one of each id, so it's smaller than the list when someone is in it twice.
  const allDifferent = new Set(picked).size === picked.length
  const allHired = picked.every((id) => findAdventurer(state.adventurers, id))
  const noCaptains = !picked.some((id) => captainOf(state.port, id) !== undefined)
  const noneScouting = !picked.some((id) => isHeroBusyScouting(state, id))
  const others = picked.filter((id) => id !== state.playerHeroId)
  return partyWithYou(state, picked).length >= 1 && others.length <= MAX_PARTY && allDifferent && allHired && noCaptains && noneScouting
}

/**
 * Who really goes: your own character first (they go on every quest), then the picked
 * heroes. You're never in it twice, even if picked too. With no character yet, just the picks.
 */
export const partyWithYou = (state: GameState, picked: readonly string[]): string[] => {
  const you = state.playerHeroId
  if (you === null || !findAdventurer(state.adventurers, you)) return [...picked]
  return [you, ...picked.filter((id) => id !== you)]
}

/** The quest before its first stop: the party at full HP, nothing met yet, carrying these supplies (and an aid quest's cargo). */
export const questAtTheGate = (state: GameState, offer: QuestOffer, party: readonly string[], supplies: Supplies, aid?: AidRun): QuestBetweenStops => {
  const atTheGate: QuestBetweenStops = {
    id: offer.id,
    name: offer.name,
    villain: offer.villain,
    place: offer.place,
    stops: offer.stops,
    stopsDone: 0,
    reward: offer.reward,
    seed: offer.seed,
    clearsCamp: offer.clearsCamp,
    challengeRating: offer.challengeRating,
    party: [...party],
    hp: fullHpOf(state.adventurers, party),
    statBonus: {},
    tags: [],
    nextFight: emptyNextFight(),
    usedGroups: [],
    lastLocation: null,
    battle: null,
    outcome: null,
    supplies,
  }
  // Only a quest that opens a town has that field at all, and only an aid quest has an aid run.
  const withTown = offer.unlocks === undefined ? atTheGate : { ...atTheGate, unlocks: offer.unlocks }
  return aid ? { ...withTown, aid } : withTown
}

/** Each party member's most HP, by adventurer id, like { a1: 30, a2: 24 }. */
const fullHpOf = (roster: readonly Adventurer[], party: readonly string[]): Record<string, number> => {
  const hp: Record<string, number> = {}
  for (const id of party) {
    // isValidParty already checked everyone is hired, so "!" is safe here.
    const adventurer = findAdventurer(roster, id)!
    hp[id] = heroMaxHp(adventurer)
  }
  return hp
}
