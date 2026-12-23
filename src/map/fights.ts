/**
 * Fights waiting for the player: battles the garrison troops have to fight.
 *
 * - An ambush: raiders stopped a convoy that had troops with it. The convoy
 *   is frozen on the road (see convoys.ts) until the player fights it out.
 * - A defense: raiders attacked a village whose troops couldn't beat them
 *   off by themselves. The village keeps making things, but sends no
 *   convoys until the fight is done.
 *
 * Each fight sends a letter to the Mail (see mail/fightLetters.ts). The
 * player opens the battle from there (see fightBattles.ts for how the battle
 * starts, runs and ends). Only troops fight these battles; heroes stay out.
 *
 * A fight is plain data inside the game state (state.fights), so it saves with the game.
 */
import {
  AMBUSH_COPPER_PER_STRENGTH,
  DEFENSE_STRENGTH_PER_BUILDING,
  FIGHT_STRENGTH_MAX,
} from '../config/garrison'
import { RESOURCE_VALUES } from '../config/mail'
import type { TroopCounts } from '../config/troops'
import type { Battle } from '../battle/battleState'
import type { GameState } from '../core/gameState'
import { BUILDING_KINDS, RESOURCE_KINDS, type Resources } from './resources'
import type { Village } from './villages'

export type FightKind = 'ambush' | 'defense'

export interface Fight {
  /** "f1", "f2"... */
  id: string
  kind: FightKind
  /** The id of the village whose troops fight: the convoy's home village, or the village under attack. */
  village: string
  /** For an ambush, the id of the frozen convoy. Null for a defense. */
  convoy: string | null
  /** How strong the enemies are: 1 or more, bigger means more and tougher enemies (see the battle's fight setups). */
  strength: number
  /** The troops in the fight: the convoy's escort, or the village's troops at home. */
  troops: TroopCounts
  /** The seed for this fight's own seeded dice (see core/random.ts), so its battle doesn't change any other rolls. */
  seed: number
  /** When it happened, on the map's clock (milliseconds since 1970). */
  startedAt: number
  /** The battle once the player has started it, or null while the fight is still waiting in the Mail. */
  battle: Battle | null
}

/**
 * How a fight ended, kept in the game state (state.fightResult) after the
 * fight itself is gone, so the battle screen can show the final board, who
 * won and which troops fell. The player clears it with dismissFightResult.
 */
export interface FightResult {
  /** The id of the fight that ended, like "f2". */
  fight: string
  kind: FightKind
  /** The name of the convoy's village, or of the village that was attacked. */
  villageName: string
  result: 'won' | 'lost'
  /** The troops that fell for good (none when the fight was won: they all come home). */
  troopsLost: TroopCounts
  /** The battle as it ended, so the screen can still draw the board. */
  battle: Battle
}

/**
 * Mixed into the dice's seed to give each new fight its own seed, without
 * rolling the dice (so making a fight doesn't change any later roll).
 * Any fixed number works, but it must never change, or saved fights would differ.
 */
const FIGHT_SEED_MIX = 0xf16e

/** A fight's own seed, made from the world dice's seed at that moment and the fight's number. */
export function fightSeed(diceSeed: number, fightNumber: number): number {
  // Math.imul multiplies like 32-bit integers do, so each fight number lands far from the last; ">>> 0" keeps it a whole number from 0 up.
  return (diceSeed ^ FIGHT_SEED_MIX ^ Math.imul(fightNumber, 0x9e3779b1)) >>> 0
}

// --- How strong the enemies are ---

/** An ambush's strength: 1, plus 1 for every AMBUSH_COPPER_PER_STRENGTH copper the convoy's load is worth. */
export function ambushStrength(load: Resources): number {
  return strengthFrom(1 + loadValue(load) / AMBUSH_COPPER_PER_STRENGTH)
}

/** A village defense's strength: 1, plus DEFENSE_STRENGTH_PER_BUILDING for every building in the village. */
export function defenseStrength(village: Village): number {
  return strengthFrom(1 + buildingCount(village) * DEFENSE_STRENGTH_PER_BUILDING)
}

/** What a convoy's load is worth in copper (each resource at its trade value, see config/mail.ts). */
export function loadValue(load: Resources): number {
  return RESOURCE_KINDS.reduce((total, kind) => total + load[kind] * RESOURCE_VALUES[kind], 0)
}

/** How many buildings the village has, of every kind together. */
export function buildingCount(village: Village): number {
  return BUILDING_KINDS.reduce((total, kind) => total + village.buildings[kind], 0)
}

/** A strength kept between 1 and FIGHT_STRENGTH_MAX, to one decimal place (like 2.4). */
function strengthFrom(raw: number): number {
  return Math.round(Math.min(FIGHT_STRENGTH_MAX, Math.max(1, raw)) * 10) / 10
}

// --- Finding fights ---

/** Every fight waiting for the player (or under way), oldest first. Screens use it for a "fights waiting" list. */
export function fightsWaiting(state: GameState): Fight[] {
  return state.fights
}

/** The fight with this id, or undefined (an action could name any id). */
export function findFight(fights: readonly Fight[], id: string): Fight | undefined {
  return fights.find((fight) => fight.id === id)
}

/** The fight whose battle is going on right now, or undefined. Only one battle runs at a time. */
export function fightInBattle(fights: readonly Fight[]): Fight | undefined {
  return fights.find((fight) => fight.battle !== null)
}

/** The defense fight waiting for this village, or undefined if it isn't under attack. */
export function defenseOf(fights: readonly Fight[], villageId: string): Fight | undefined {
  return fights.find((fight) => fight.kind === 'defense' && fight.village === villageId)
}

/** True while the village waits to be defended: it keeps making things but sends no convoys. */
export function isUnderAttack(fights: readonly Fight[], villageId: string): boolean {
  return defenseOf(fights, villageId) !== undefined
}

/** The ambush fight for this convoy, or undefined if the convoy isn't held up. Screens use it to open the battle from a frozen cart. */
export function ambushOf(fights: readonly Fight[], convoyId: string): Fight | undefined {
  return fights.find((fight) => fight.kind === 'ambush' && fight.convoy === convoyId)
}

/** The list with this fight swapped for a changed copy (matched by id). */
export function replaceFight(fights: readonly Fight[], changed: Fight): Fight[] {
  return fights.map((fight) => (fight.id === changed.id ? changed : fight))
}

/** The list without the fight with this id. */
export function withoutFight(fights: readonly Fight[], id: string): Fight[] {
  return fights.filter((fight) => fight.id !== id)
}
