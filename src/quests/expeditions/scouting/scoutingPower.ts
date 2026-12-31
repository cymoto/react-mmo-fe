/**
 * A scouting party's power (n): each hero is worth their level x POWER_PER_LEVEL plus their gear
 * points, and the party is worth them all added up. A card needs POWER_NEEDED_PER_CR_STOP x its
 * challenge rating x its stops. Gear points are what the gear adds in a fight, not what it cost.
 */
import { POWER_NEEDED_PER_CR_STOP, POWER_PER_GEAR_POINT, POWER_PER_LEVEL } from '../../../config/scoutingParties'
import type { GameState } from '../../../core/gameState'
import { gearBonus, type BonusKind } from '../../../gear/gear'
import { findAdventurer, type Adventurer } from '../../../heroes/adventurers'
import { uniqueGearAttack, uniqueGearDefense } from '../../../uniqueHeroes/uniqueGear'
import { EXPEDITION_KIND } from '../../kinds/questKinds'
import type { ExpeditionRisk } from '../expeditionTypes'

/** The kinds of gear bonus that count as gear points: all four. */
const COUNTED_BONUSES: readonly BonusKind[] = ['attack', 'armor', 'spellPower', 'miraclePower']

/**
 * A hero's gear points: the attack, armor, spell power and miracle power bonuses of their weapon and
 * armor, their amulet's stat points, and a unique hero's own weapon and outfit (with their upgrades).
 */
export const gearPoints = (hero: Adventurer): number => {
  const worn = COUNTED_BONUSES.reduce((total, kind) => total + gearBonus(hero, kind), 0)
  return worn + amuletPointsOf(hero) + uniqueGearAttack(hero) + uniqueGearDefense(hero)
}

/** The stat points the hero's amulet gives (0 with none on). */
const amuletPointsOf = (hero: Adventurer): number => {
  // Object.values gives the numbers out of { strength: 2, faith: 1 }; "?? {}" stands in for no amulet.
  return Object.values(hero.gear.amulet?.points ?? {}).reduce((total, points) => total + (points ?? 0), 0)
}

/** One hero's power: level x POWER_PER_LEVEL plus gear points x POWER_PER_GEAR_POINT. */
export const heroPower = (hero: Adventurer): number => {
  return hero.level * POWER_PER_LEVEL + gearPoints(hero) * POWER_PER_GEAR_POINT
}

/** The party's power: every picked hero's on the roster, added up (an id not on the roster adds nothing). */
export const partyPower = (state: GameState, party: readonly string[]): number => {
  return heroesOf(state, party).reduce((total, hero) => total + heroPower(hero), 0)
}

/** The power a card needs: POWER_NEEDED_PER_CR_STOP x its risk's challenge rating x its stops. */
export const powerNeeded = (risk: ExpeditionRisk, stops: number): number => {
  return POWER_NEEDED_PER_CR_STOP * EXPEDITION_KIND.risks[risk].challengeRating * stops
}

/** The picked heroes who are on the roster, in the order picked. */
export const heroesOf = (state: GameState, party: readonly string[]): Adventurer[] => {
  return party.map((id) => findAdventurer(state.adventurers, id)).filter((hero): hero is Adventurer => hero !== undefined)
}
