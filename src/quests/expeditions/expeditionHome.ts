/**
 * Coming home from an expedition (n). Whatever happened, the supplies the party didn't use go
 * back to the kingdom. Then:
 * - a trip that came home brings its haul to the kingdom's store, like a convoy (copper goes to
 *   your money), and every party member gets experiencePerStop for each stop. Nothing else: no
 *   reward copper, no loot, and it never opens a town.
 * - a failed trip (a fight lost, everyone fallen, or your own character fallen if they went) brings no haul.
 */
import type { GameState } from '../../core/gameState'
import { earn } from '../../economy/wallet'
import { playerHero } from '../../heroes/playerCharacter'
import { addSupplies, emptySupplies, type SupplyKind } from '../../map/resources'
import { everyoneFell, playerHeroFell, type ActiveQuest, type QuestResult } from '../activeQuest'
import { giveExperience } from '../comingHome'
import { EXPEDITION_KIND } from '../kinds/questKinds'
import { returnSupplies } from '../questSupplies'
import { expeditionHaulSoFar } from './expeditionSites'
import type { ExpeditionRun } from './expeditionTypes'

/** Ends the trip: the party comes home, with the haul unless it `failed`. */
export const comeHomeFromExpedition = (state: GameState, quest: ActiveQuest, failed: boolean): GameState => {
  const restocked = returnSupplies(state, quest.supplies)
  return failed ? homeEmptyHanded(restocked, quest) : homeWithTheHaul(restocked, quest)
}

/** The trip failed: no haul, no experience. If your own character's fall failed it, the result names them. */
const homeEmptyHanded = (state: GameState, quest: ActiveQuest): GameState => {
  const fallenHero = !everyoneFell(quest) && playerHeroFell(quest, state.playerHeroId) ? (playerHero(state)?.name ?? null) : null
  return { ...state, activeQuest: null, questResult: { ...emptyResult(quest.name), fallenHero, expeditionHaul: null } }
}

/** The trip came home: the haul to the kingdom, and experience for each stop to every party member. */
const homeWithTheHaul = (state: GameState, quest: ActiveQuest): GameState => {
  const expedition = quest.expedition!
  const amount = expeditionHaulSoFar(expedition)
  const experience = quest.stops * EXPEDITION_KIND.experiencePerStop
  const result: QuestResult = { ...emptyResult(quest.name), cameHome: true, copper: expedition.resource === 'copper' ? amount : 0, experience, expeditionHaul: { resource: expedition.resource, amount } }
  return {
    ...withHaul(state, expedition, amount),
    adventurers: giveExperience(state.adventurers, quest.party, experience),
    activeQuest: null,
    questResult: result,
  }
}

/** The state with the haul in it: copper to your money, any other resource to the kingdom's store. */
const withHaul = (state: GameState, expedition: ExpeditionRun, amount: number): GameState => {
  if (expedition.resource === 'copper') return earn(state, amount)
  const haul = { ...emptySupplies(), [expedition.resource as SupplyKind]: amount }
  return { ...state, map: { ...state.map, supplies: addSupplies(state.map.supplies, haul) } }
}

/** A result that brought nothing home, for this trip's name. */
const emptyResult = (name: string): QuestResult => {
  return { name, cameHome: false, copper: 0, experience: 0, loot: null, helpedVillage: null, clearedCamp: null, fallenHero: null, unlockedTown: null }
}
