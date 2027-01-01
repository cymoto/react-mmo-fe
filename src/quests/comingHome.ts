/**
 * Coming home: the quest is over, after its last stop or because it failed
 * (everyone fell, or your own character did).
 *
 * Whatever happened, the supplies the party didn't use go back to the kingdom.
 * If anyone is still standing, the party also brings home:
 * - the reward's copper, and the reward's experience for each party member,
 * - maybe one armory item for the stash (a dice roll, see LOOT_CHANCE),
 * - a grateful village, if the party helped travellers on the road,
 * - a cleared road, if this was a quest to clear a bandit camp,
 * - the locked town the quest named opened, if the last battle had a boss (see map/townUnlocks.ts).
 * If the quest failed (a fall, or a battle you gave up), nothing is paid.
 * An aid quest's ships go back to port either way; it never counts as a boss win, and a lost
 * battle or lost cargo fails it (see aid/aidHome.ts).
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
import { withBossWin, type BossWin } from '../map/townUnlocks'
import { BOSS_UNIT_ID } from '../battle/enemies/enemyUnits'
import { everyoneFell, playerHeroFell, questFailed, type ActiveQuest, type QuestResult } from './activeQuest'
import { playerHero } from '../heroes/playerCharacter'
import { returnSupplies } from './questSupplies'
import { earn } from '../economy/wallet'
import { aidFailed } from './aid/aidQuest'
import { aidDelivered, aidShipsHome } from './aid/aidHome'
import { wasGivenUp } from '../battle/turns/giveUp'

/** Ends the quest: the party comes home, with the reward unless it failed (everyone, or your own character, fell). */
export const comeHome = (state: GameState, quest: ActiveQuest): GameState => {
  // Unused supplies come back to the kingdom whether the quest was won or lost.
  const restocked = aidShipsHome(returnSupplies(state, quest.supplies), quest.aid)
  // A lost battle fails the quest too: besides a fall, that's a battle you gave up (see battle/turns/giveUp.ts).
  const failed = questFailed(quest, state.playerHeroId) || aidFailed(quest.aid) || quest.battle?.result === 'lost'
  return failed ? homeEmptyHanded(restocked, quest) : homeWithTheReward(restocked, quest)
}

/** The quest failed: it ends and pays nothing. If your own character's fall failed it, the result names them. */
const homeEmptyHanded = (state: GameState, quest: ActiveQuest): GameState => {
  const fallenHero = !everyoneFell(quest) && playerHeroFell(quest, state.playerHeroId) ? (playerHero(state)?.name ?? null) : null
  const result: QuestResult = { name: quest.name, cameHome: false, copper: 0, experience: 0, loot: null, helpedVillage: null, clearedCamp: null, fallenHero, unlockedTown: null, aidDelivered: null, aidLost: quest.aid !== undefined }
  return { ...state, activeQuest: null, questResult: withGaveUp(result, quest) }
}

/** The result, marked "gave up" when the quest's battle was given up (so the notice says so, not that everyone fell). */
export const withGaveUp = (result: QuestResult, quest: ActiveQuest): QuestResult => {
  return quest.battle && wasGivenUp(quest.battle) ? { ...result, gaveUp: true } : result
}

/** Someone is still standing: pay the reward, hand out experience and loot, and tell the villages. */
const homeWithTheReward = (state: GameState, quest: ActiveQuest): GameState => {
  const news = homecomingNews(state.map, quest)
  const result: QuestResult = {
    name: quest.name,
    cameHome: true,
    ...quest.reward,
    loot: news.loot,
    helpedVillage: news.helpedVillage,
    clearedCamp: news.clearedCamp,
    fallenHero: null,
    unlockedTown: news.unlockedTown,
    aidDelivered: aidDelivered(quest),
  }
  return {
    ...earn(state, quest.reward.copper),
    map: news.map,
    adventurers: giveExperience(state.adventurers, quest.party, quest.reward.experience),
    stash: news.loot ? [...state.stash, news.loot] : state.stash,
    activeQuest: null,
    questResult: result,
  }
}

/** What a party that came home brings with it besides the reward: maybe loot, and the map with its news. */
interface HomecomingNews {
  loot: GearId | null
  /** The map after the grateful village, the cleared camp and the boss win. */
  map: WorldMap
  helpedVillage: string | null
  clearedCamp: string | null
  unlockedTown: string | null
}

/** Rolls the loot and the grateful village with the quest's dice, then clears the camp and counts the boss win. */
const homecomingNews = (map: WorldMap, quest: ActiveQuest): HomecomingNews => {
  const dice = new SeededDice(quest.seed)
  // The loot is rolled before the grateful village is picked. Keep that order:
  // swapping it would change what a saved quest brings home.
  const loot = rollLoot(dice)
  const thanks = quest.tags.includes(HELPED_TRAVELLERS_TAG) ? thankedVillage(map, dice) : null
  const clearing = clearCampOnRoad(thanks?.map ?? map, quest.clearsCamp)
  const win = bossWinIfAny(clearing.map, quest)
  return { loot, map: win.map, helpedVillage: thanks?.villageName ?? null, clearedCamp: clearing.villageName, unlockedTown: win.unlocked }
}

/** A change to the map, and the name of the village it was about (or null when nothing changed). */
interface VillageNews {
  map: WorldMap
  villageName: string | null
}

/** The party helped travellers, so word reaches a village (picked at random), which turns grateful. A map with no villages stays as it is. */
export const thankedVillage = (map: WorldMap, dice: SeededDice): VillageNews => {
  // A map with no villages has no one to thank (picking from an empty list gives undefined).
  if (map.villages.length === 0) return { map, villageName: null }
  const village = dice.pickFrom(map.villages)
  const grateful = withMood(village, 'grateful', map.clock)
  return { map: addMapLog(replaceVillage(map, grateful), moodStartLine(village, 'grateful')), villageName: village.name }
}

/** For a quest that clears a bandit camp: the camp on that village's road is gone, and the map log says so. */
export const clearCampOnRoad = (map: WorldMap, villageId: string | null): VillageNews => {
  const village = villageId ? findVillage(map, villageId) : undefined
  if (!village) return { map, villageName: null }
  const cleared = replaceVillage(map, clearedCamp(village))
  return { map: addMapLog(cleared, `Your party cleared the bandit camp on the road to ${village.name}.`), villageName: village.name }
}

/** True when the quest's last battle had a boss in it (every quest villain fights as one, see battle/enemies/enemyUnits.ts). */
const hadBossBattle = (quest: ActiveQuest): boolean => {
  return quest.battle?.units.some((unit) => unit.side === 'enemy' && unit.id === BOSS_UNIT_ID) ?? false
}

/**
 * The map after the quest: a boss win counted if its battle had a boss (opening the town the
 * quest named, if it named one), otherwise just as it was. An aid quest never counts (n).
 */
const bossWinIfAny = (map: WorldMap, quest: ActiveQuest): BossWin => {
  return hadBossBattle(quest) && !quest.aid ? withBossWin(map, quest.unlocks) : { map, unlocked: null }
}

/** LOOT_CHANCE of the time (half), one random armory item; otherwise null. */
export const rollLoot = (dice: SeededDice): GearId | null => {
  if (dice.next() >= LOOT_CHANCE) return null
  return dice.pickFrom(GEAR_IDS)
}

/** The roster with `amount` experience added to each party member (which can level them up). */
export const giveExperience = (roster: readonly Adventurer[], party: readonly string[], amount: number): Adventurer[] => {
  let result = [...roster]
  for (const id of party) {
    const adventurer = findAdventurer(result, id)
    if (adventurer) result = replaceAdventurer(result, addExperience(adventurer, amount))
  }
  return result
}
