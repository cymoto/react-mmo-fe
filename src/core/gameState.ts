/**
 * The game state: everything the game needs to remember, as plain data.
 *
 * It is plain JSON on purpose. That makes it easy to save, and later a
 * server can hold the same object when multiplayer is added.
 */
import type { Adventurer } from '../heroes/adventurers'
import type { GearId } from '../gear/gear'
import { newWorldMap, type WorldMap } from '../map/worldMap'
import type { QuestOffer } from '../quests/questBoard'
import type { ActiveQuest, QuestResult } from '../quests/questRun'
import type { Supplies } from '../map/resources'
import { newInbox, type Inbox } from '../mail/inbox'
import type { Fight, FightResult } from '../map/raids/fights'
import { SeededDice } from './random'
import { STARTING_COPPER } from '../config/startingGame'

/**
 * Bump this when the shape of GameState changes, so old saves can be upgraded
 * (see saving/saveFormat.ts). Version 2 added buildings and away earnings.
 * Version 3 added the seed, the roster and the inn's recruits.
 * Version 4 added the stash, and gear, deities and starting stats on adventurers.
 * Version 5 added the quest board, the quest under way and the last quest's result.
 * Version 6 added the grid battle to the quest under way.
 * Version 7 added an AI brain (tags and mode) to every unit in a battle.
 * Version 8 added learned spells on adventurers, and parrying (plus the
 * parry and musket rules on battle units).
 * Versions 9 to 12 removed Charisma, renamed the rifle, and added lakes and mortar rules to battles.
 * Version 13 swapped the village's buildings for the world map, and added supplies to quests and battles.
 * Version 14 added the secondary weapon slot and enemy abilities.
 * Version 15 added the Barrier miracle (a Barrier's turns left on battle units).
 * Version 16 added the stable to villages.
 * Version 17 added fight scenes to battles; version 18 made them cover spells and abilities.
 * Version 19 made the secondary slot take only secondary weapons.
 * Version 20 added the map's tally and a fuller away report.
 * Version 21 added Haste and Ice Wall (a unit's Haste turns, a battle's ice).
 * Version 22 added forests to battle maps.
 * Version 23 added village moods, and the village a quest's help on the road made grateful.
 * Version 24 added bandit camps on roads, and quests that clear them.
 * Version 25 added setup and aftermath lines to quest events.
 * Version 26 added the mail inbox (trade offers from other kingdoms).
 * Version 27 added next-battle buffs and tougher or weaker enemies from quest events.
 * Version 28 added challenge ratings to quests.
 * Version 29 swapped the sword and shield for a lance and shield.
 * Version 30 added garrison troops: one garrison per village with a level,
 * troops at home and an escort setting, troops on convoys, fights waiting
 * for the player, how the last fight ended, and troop upkeep.
 * Version 31 took away the secondary weapon slot: everyone carries one weapon.
 * Version 32 gave every hero a look: face, skin tone, hair style and hair color.
 * Version 33 made every convoy take 1 of each troop by default; villages with no escort set got it.
 */
export const SAVE_VERSION = 33

/** What happened while the game was closed, shown once on Home. */
export interface AwayEarnings {
  /** Copper earned while away. */
  copper: number
  /** How many seconds of being away were paid for (at most 8 hours). */
  seconds: number
  /** The supplies convoys brought in. */
  supplies: Supplies
  /** Convoys that arrived, and convoys raiders robbed on the road. */
  convoys: number
  robbed: number
  /** Village raids beaten off, and raids that took a village's store. */
  raidsBeaten: number
  raidsLost: number
}

export interface GameState {
  /** Which save format this state uses. */
  version: number
  /** All the player's money, counted in copper (see coins.ts). */
  copper: number
  /** The moment (in milliseconds since 1970) that income was last paid up to. */
  lastTickAt: number
  /** The world map: the kingdom, its villages, convoys and supplies (see map/worldMap.ts). */
  map: WorldMap
  /** What was earned during the last time away, or null when there's nothing to show. */
  awayEarnings: AwayEarnings | null
  /** The seeded dice's current seed. Every random roll uses it and moves it on (see random.ts). */
  seed: number
  /** The number used for the next adventurer id ("a1", "a2"...), so every id is different. */
  nextAdventurerNumber: number
  /** The adventurers you've hired (the roster). */
  adventurers: Adventurer[]
  /** The adventurers the inn is offering right now. */
  recruits: Adventurer[]
  /** When the inn rolls a new list of recruits (milliseconds since 1970). */
  recruitsRefreshAt: number
  /** Items bought at the armory that nobody is wearing right now (item ids; the same id can be in it twice). */
  stash: GearId[]
  /** The quests on the quest board right now. */
  questOffers: QuestOffer[]
  /** The number used for the next quest id ("q1", "q2"...). */
  nextQuestNumber: number
  /** The quest the party is on, or null when nobody is out. */
  activeQuest: ActiveQuest | null
  /** How the last quest went, shown once on the quest board, or null. */
  questResult: QuestResult | null
  /** The player's mail: trade offers from other kingdoms, and letters about fights (see mail/inbox.ts). */
  mail: Inbox
  /** Ambushed convoys and attacked villages waiting for the player to fight it out, oldest first (see map/raids/fights.ts). */
  fights: Fight[]
  /** The number used for the next fight's id ("f1", "f2"...). */
  nextFightNumber: number
  /** How the last fight's battle ended, shown once on the battle screen, or null (see map/raids/fights.ts). */
  fightResult: FightResult | null
  /** The part of a copper of troop upkeep owed but not paid yet (from 0 up to 1; see economy/upkeep.ts). */
  upkeepOwed: number
}

/**
 * Mixed into the game's seed to give the world map and the mail their own
 * dice. Any fixed numbers work, but they must never change: old saves made
 * their maps and inboxes with them (see saving/saveUpgrades.ts).
 * ("^" is XOR: it flips some bits of the seed, giving a different but still fixed seed.)
 */
export const MAP_SEED_MIX = 0x5eed
export const MAIL_SEED_MIX = 0x3a11

/**
 * A brand-new game that starts at the given moment.
 * The seed decides every random roll. It defaults to the start time,
 * so each new game gets its own recruits.
 */
export function createNewGame(now: number, seed: number = now): GameState {
  // The map's village names get their own dice, so the inn's first recruits stay the same as before.
  const mapDice = new SeededDice(seed ^ MAP_SEED_MIX)
  return {
    version: SAVE_VERSION,
    copper: STARTING_COPPER,
    lastTickAt: now,
    map: newWorldMap(mapDice, now),
    awayEarnings: null,
    seed: seed >>> 0,
    nextAdventurerNumber: 1,
    adventurers: [],
    // The inn is due right away, so the first tick rolls the first recruits.
    recruits: [],
    recruitsRefreshAt: now,
    stash: [],
    // The board is empty, so the first tick puts the first quests on it.
    questOffers: [],
    nextQuestNumber: 1,
    activeQuest: null,
    questResult: null,
    // The mail rolls its own dice (see mail/inbox.ts), so it doesn't change the other rolls.
    mail: newInbox(now, seed ^ MAIL_SEED_MIX),
    fights: [],
    nextFightNumber: 1,
    fightResult: null,
    upkeepOwed: 0,
  }
}
