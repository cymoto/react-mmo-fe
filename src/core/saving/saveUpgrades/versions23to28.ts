/**
 * Save upgrades for versions 23 to 28: village moods, bandit camps, event
 * lines, mail, quest consequences and challenge ratings (see
 * ../saveUpgrades.ts for how the steps run, one version at a time).
 */
import { DEFAULT_CHALLENGE_RATING } from '../../../config/challengeRating'
import { newInbox } from '../../../mail/inbox'
import { MAIL_SEED_MIX } from '../../gameState'
import { eachRecord, eachVillage, hasVillageList, isRecord, numberOr, type SaveData } from '../saveData'

/** Version 23 added village moods (festivals, sicknesses, grateful villages). Every village starts in none. */
export function upgradeToVersion23(data: SaveData): SaveData {
  // A save with no list of villages only gets the new version number
  // (its last quest's result is left alone too, as this upgrade always did).
  if (!hasVillageList(data.map)) return { ...data, version: 23 }
  const map = eachVillage(data.map, (village) => ({ ...village, mood: null }))
  const questResult = isRecord(data.questResult) ? { ...data.questResult, helpedVillage: null } : data.questResult
  return { ...data, version: 23, map, questResult }
}

/** Version 24 added bandit camps. No road has one yet, and no quest offered or under way clears one. */
export function upgradeToVersion24(data: SaveData): SaveData {
  return {
    ...data,
    version: 24,
    map: eachVillage(data.map, (village) => ({ ...village, banditCamp: false })),
    questOffers: eachRecord(data.questOffers, (offer) => ({ ...offer, clearsCamp: null })),
    activeQuest: isRecord(data.activeQuest) ? { ...data.activeQuest, clearsCamp: null } : data.activeQuest,
    questResult: isRecord(data.questResult) ? { ...data.questResult, clearedCamp: null } : data.questResult,
  }
}

/** Version 25 added setup and aftermath lines to events. The stop under way has none. */
export function upgradeToVersion25(data: SaveData): SaveData {
  const quest = data.activeQuest
  if (!isRecord(quest) || !isRecord(quest.event)) return { ...data, version: 25 }
  const event = quest.event
  const setup = typeof event.setup === 'string' ? event.setup : ''
  const aftermath = typeof event.aftermath === 'string' ? event.aftermath : ''
  return { ...data, version: 25, activeQuest: { ...quest, event: { ...event, setup, aftermath } } }
}

/**
 * Version 26 added mail. Old saves get an empty inbox whose clock starts at
 * the last tick (so no mail piles up for time before mail existed), and a
 * mail seed mixed from the game's seed, the same way a new game makes one.
 */
export function upgradeToVersion26(data: SaveData): SaveData {
  const lastTickAt = numberOr(data.lastTickAt, 0)
  const seed = numberOr(data.seed, lastTickAt)
  return { ...data, version: 26, mail: newInbox(lastTickAt, seed ^ MAIL_SEED_MIX) }
}

/**
 * Version 27 added next-battle buffs and tougher or weaker enemies from quest
 * events. A quest under way has none of them yet.
 */
export function upgradeToVersion27(data: SaveData): SaveData {
  const quest = data.activeQuest
  if (!isRecord(quest) || !isRecord(quest.nextFight)) return { ...data, version: 27 }
  const nextFight = { ...quest.nextFight, enemyHp: 0, enemyAttack: 0, buffs: {} }
  return { ...data, version: 27, activeQuest: { ...quest, nextFight } }
}

/** Version 28 added challenge ratings. Every quest made before then is CR 1, the same as every new quest for now. */
export function upgradeToVersion28(data: SaveData): SaveData {
  return {
    ...data,
    version: 28,
    questOffers: eachRecord(data.questOffers, (offer) => ({ ...offer, challengeRating: DEFAULT_CHALLENGE_RATING })),
    activeQuest: isRecord(data.activeQuest) ? { ...data.activeQuest, challengeRating: DEFAULT_CHALLENGE_RATING } : data.activeQuest,
  }
}
