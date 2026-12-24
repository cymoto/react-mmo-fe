/**
 * Coming home: the quest is over, after its last stop or because everyone fell.
 *
 * Whatever happened, the supplies the party didn't use go back to the kingdom.
 * If anyone is still standing, the party also brings home:
 * - the reward's copper, and the reward's experience for each party member,
 * - maybe one armory item for the stash (a dice roll, see LOOT_CHANCE),
 * - a grateful village, if the party helped travellers on the road,
 * - a cleared road, if this was a quest to clear a bandit camp.
 * If everyone fell, nothing is paid.
 */
import type { GameState } from '../core/gameState'
import { SeededDice } from '../core/random'
import { HELPED_TRAVELLERS_TAG, LOOT_CHANCE } from '../config/quests'
import { GEAR_IDS, type GearId } from '../gear/gear'
import { findAdventurer, replaceAdventurer, type Adventurer } from '../heroes/adventurers'
import { addExperience } from '../heroes/levels'
import { clearedCamp } from '../map/raids/banditCamps'
import { moodStartLine, withMood } from '../map/villageMoods'
import { addMapLog, findVillage, replaceVillage, type WorldMap } from '../map/worldMap'
import { everyoneFell, type ActiveQuest, type QuestResult } from './activeQuest'
import { returnSupplies } from './questSupplies'

/** Ends the quest: the party comes home, with the reward unless everyone fell. */
export function comeHome(state: GameState, quest: ActiveQuest): GameState {
  // Unused supplies come back to the kingdom whether the quest was won or lost.
  const restocked = returnSupplies(state, quest.supplies)
  return everyoneFell(quest) ? homeEmptyHanded(restocked, quest) : homeWithTheReward(restocked, quest)
}

/** Everyone fell: the quest ends and pays nothing. */
function homeEmptyHanded(state: GameState, quest: ActiveQuest): GameState {
  const result: QuestResult = { name: quest.name, cameHome: false, copper: 0, experience: 0, loot: null, helpedVillage: null, clearedCamp: null }
  return { ...state, activeQuest: null, questResult: result }
}

/** Someone is still standing: pay the reward, hand out experience and loot, and tell the villages. */
function homeWithTheReward(state: GameState, quest: ActiveQuest): GameState {
  const dice = new SeededDice(quest.seed)
  // The loot is rolled before the grateful village is picked. Keep that order:
  // swapping it would change what a saved quest brings home.
  const loot = rollLoot(dice)
  const thanks = quest.tags.includes(HELPED_TRAVELLERS_TAG) ? thankedVillage(state.map, dice) : null
  const clearing = clearCampOnRoad(thanks?.map ?? state.map, quest.clearsCamp)
  const result: QuestResult = {
    name: quest.name,
    cameHome: true,
    ...quest.reward,
    loot,
    helpedVillage: thanks?.villageName ?? null,
    clearedCamp: clearing.villageName,
  }
  return {
    ...state,
    map: clearing.map,
    copper: state.copper + quest.reward.copper,
    adventurers: giveExperience(state.adventurers, quest.party, quest.reward.experience),
    stash: loot ? [...state.stash, loot] : state.stash,
    activeQuest: null,
    questResult: result,
  }
}

/** A change to the map, and the name of the village it was about (or null when nothing changed). */
interface VillageNews {
  map: WorldMap
  villageName: string | null
}

/** The party helped travellers, so word reaches a village (picked at random), which turns grateful. */
export function thankedVillage(map: WorldMap, dice: SeededDice): VillageNews {
  const village = dice.pickFrom(map.villages)
  const grateful = withMood(village, 'grateful', map.clock)
  return { map: addMapLog(replaceVillage(map, grateful), moodStartLine(village, 'grateful')), villageName: village.name }
}

/** For a quest that clears a bandit camp: the camp on that village's road is gone, and the map log says so. */
export function clearCampOnRoad(map: WorldMap, villageId: string | null): VillageNews {
  const village = villageId ? findVillage(map, villageId) : undefined
  if (!village) return { map, villageName: null }
  const cleared = replaceVillage(map, clearedCamp(village))
  return { map: addMapLog(cleared, `Your party cleared the bandit camp on the road to ${village.name}.`), villageName: village.name }
}

/** LOOT_CHANCE of the time (half), one random armory item; otherwise null. */
export function rollLoot(dice: SeededDice): GearId | null {
  if (dice.next() >= LOOT_CHANCE) return null
  return dice.pickFrom(GEAR_IDS)
}

/** The roster with `amount` experience added to each party member (which can level them up). */
export function giveExperience(roster: readonly Adventurer[], party: readonly string[], amount: number): Adventurer[] {
  let result = [...roster]
  for (const id of party) {
    const adventurer = findAdventurer(result, id)
    if (adventurer) result = replaceAdventurer(result, addExperience(adventurer, amount))
  }
  return result
}
