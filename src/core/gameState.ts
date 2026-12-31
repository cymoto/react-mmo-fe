/**
 * The game state: everything the game needs to remember, as plain data.
 *
 * It is plain JSON on purpose. That makes it easy to save, and later a
 * server can hold the same object when multiplayer is added.
 */
import type { Adventurer } from '../heroes/adventurers'
import type { GearId } from '../gear/gear'
import type { AmuletTier } from '../gear/amulets'
import type { ItemBag } from '../items/items'
import { newWorldMap, type WorldMap } from '../map/worldMap'
import type { QuestOffer } from '../quests/questBoard'
import type { ActiveQuest, QuestResult } from '../quests/questRun'
import type { Supplies } from '../map/resources'
import { newInbox, type Inbox } from '../mail/inbox'
import type { Fight, FightResult } from '../map/raids/fights'
import { newPort, type Port } from '../port/port'
import { SeededDice } from './random'
import { STARTING_COPPER } from '../config/startingGame'
import type { Money } from '../economy/money'
import type { GiftBox } from '../economy/gifts'
import type { SpellId } from '../battle/magic/spells'
import type { AidBoard } from '../quests/aid/aidBoard'
import type { ExpeditionBoard } from '../quests/expeditions/expeditionTypes'
import type { ScoutingParty } from '../quests/expeditions/scouting/scoutingTypes'
import type { UniqueHeroProgress } from '../uniqueHeroes/uniqueHeroes'
import type { UniqueHeroId } from '../config/uniqueHeroes'

/**
 * Bump this when the shape of GameState changes.
 * Versions 1 to 39 came before. Version 40 added village unlocks (map.bossWins, see
 * map/townUnlocks.ts) and cleared every older save, so all players start fresh with one
 * village open (n: "Yes, wipe and build"). A save from before 40, in this browser or
 * online, reads as no save (see saving/saveFormat.ts), and nothing upgrades old saves any more.
 * A later change can add a field without a new version if it's optional, or if a fill-in
 * like saving/missingTroopKinds.ts gives old saves a safe value.
 */
export const SAVE_VERSION = 40

/** What happened while the game was closed, shown once on Home. */
export interface AwayEarnings {
  /** Money earned while away, counted in copper (less upkeep, so it can be below 0). */
  copper: Money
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
  /** All the player's money: a BigInt count of copper (see economy/money.ts for the tiers, copper up to red diamond). */
  copper: Money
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
  /** The adventurers you've hired (the roster). Your own character is on it too. */
  adventurers: Adventurer[]
  /**
   * The id of your own character on the roster (see heroes/playerCharacter.ts), or null
   * before you've made one. A new game opens the character maker until it's set.
   */
  playerHeroId: string | null
  /** The adventurers the inn is offering right now. */
  recruits: Adventurer[]
  /** When the inn rolls a new list of recruits (milliseconds since 1970). */
  recruitsRefreshAt: number
  /** Items bought at the armory that nobody is wearing right now (item ids; the same id can be in it twice). */
  stash: GearId[]
  /** Amulets bought that nobody is wearing, by tier (the same tier can be in it twice; see gear/amulets.ts). */
  amuletStash: AmuletTier[]
  /** Items bought at the Bazaar that no hero carries yet, like { potion: 4 } (see items/items.ts). */
  itemStash: ItemBag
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
  /** The port town on the shore: its buildings, ships, trade trips and pirate fights (see port/port.ts). */
  port: Port
  /**
   * Money the admin gave this player: the "You got 5 gold" note and the gifts already added (see economy/gifts.ts).
   * Optional, so older saves (and games that never got a gift) simply have none; no save upgrade needed.
   */
  giftBox?: GiftBox
  /**
   * The spells and miracles the kingdom has unlocked at the Magic Academy and Temple, in the
   * order they were unlocked (see spellTrees/spellTrees.ts). Heal and Firebolt start unlocked and
   * aren't listed. Optional, so older saves simply have nothing extra unlocked; no save upgrade needed.
   */
  unlockedSpells?: SpellId[]
  /**
   * When the quest board's next aid quest rolls, and how many have rolled (see quests/aid/aidBoard.ts).
   * Optional, so an older save simply rolls its first aid quest on the next tick; no save upgrade needed.
   */
  aidBoard?: AidBoard
  /**
   * The Expeditions board's cards, one for each resource (see quests/expeditions/expeditionBoard.ts).
   * Optional: a game that hasn't taken a trip yet (an older save too) reads its first board from its seed; no save upgrade needed.
   */
  expeditionBoard?: ExpeditionBoard
  /**
   * Scouting parties sent on expeditions without you: the ones out, and failed ones back and worn out
   * (see quests/expeditions/scouting/). Optional, so an older save simply has none; no save upgrade needed.
   */
  scoutingParties?: ScoutingParty[]
  /**
   * How far each unique hero's quests have got, and whether they've joined (see uniqueHeroes/uniqueHeroes.ts).
   * Optional, so an older save (or a hero not met yet) reads as no quests done; no save upgrade needed.
   */
  uniqueHeroes?: Partial<Record<UniqueHeroId, UniqueHeroProgress>>
}

/**
 * Mixed into the game's seed to give the world map, the mail and the port their own
 * dice. Any fixed numbers work, but changing one changes every new game's map, inbox or port.
 * ("^" is XOR: it flips some bits of the seed, giving a different but still fixed seed.)
 */
export const MAP_SEED_MIX = 0x5eed
export const MAIL_SEED_MIX = 0x3a11
export const PORT_SEED_MIX = 0x9047

/**
 * A brand-new game that starts at the given moment.
 * The seed decides every random roll. It defaults to the start time,
 * so each new game gets its own recruits.
 */
export const createNewGame = (now: number, seed: number = now): GameState => {
  return {
    version: SAVE_VERSION,
    copper: STARTING_COPPER,
    lastTickAt: now,
    awayEarnings: null,
    seed: seed >>> 0,
    upkeepOwed: 0,
    ...newHeroParts(now),
    ...newQuestParts(),
    ...newWorldParts(now, seed),
  }
}

/** A new game's heroes and their gear: no character yet, no adventurers, an empty stash. */
const newHeroParts = (now: number) => {
  return {
    nextAdventurerNumber: 1,
    adventurers: [],
    // No character yet: the character maker comes first.
    playerHeroId: null,
    // The inn is due right away, so the first tick rolls the first recruits.
    recruits: [],
    recruitsRefreshAt: now,
    stash: [],
    amuletStash: [],
    itemStash: {},
  } satisfies Partial<GameState>
}

/** A new game's quests: the board is empty, so the first tick puts the first quests on it. */
const newQuestParts = () => {
  return {
    questOffers: [],
    nextQuestNumber: 1,
    activeQuest: null,
    questResult: null,
  } satisfies Partial<GameState>
}

/**
 * A new game's world: the map, the mail, the fights and the port.
 * The map, the mail and the port each roll their own dice (the seed mixed with their
 * own number above), so none of them changes the others' rolls, or the inn's first recruits.
 */
const newWorldParts = (now: number, seed: number) => {
  return {
    map: newWorldMap(new SeededDice(seed ^ MAP_SEED_MIX), now),
    mail: newInbox(now, seed ^ MAIL_SEED_MIX),
    fights: [],
    nextFightNumber: 1,
    fightResult: null,
    port: newPort(now, seed ^ PORT_SEED_MIX),
  } satisfies Partial<GameState>
}
