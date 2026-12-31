/**
 * A scouting party's supplies (n): the player sends some of each kind the party can use (a slider
 * per kind, starting at "enough"). "Enough" is what the party uses up over the whole trip:
 *
 *   arrows       for each hero with a bow or crossbow
 *   gunpowder    for each hero with a musket or pistols (more for a mortar)
 *   crystals     for each hero who knows a spell (Vairess's Fae talents need none)
 *   reverence    for each hero who knows a miracle
 *   food, medicine  for every hero
 *
 * each for every stop of the card (the numbers are in src/config/scoutingParties.ts). A kind nobody
 * can use isn't shown, isn't taken and adds nothing (n: "sending arrows if no archer doesn't do anything").
 */
import {
  ARROWS_PER_STOP_PER_ARCHER,
  CRYSTALS_PER_STOP_PER_CASTER,
  FOOD_PER_STOP_PER_HERO,
  GUNPOWDER_PER_STOP_PER_GUN,
  GUNPOWDER_PER_STOP_PER_MORTAR,
  MEDICINE_PER_STOP_PER_HERO,
  REVERENCE_PER_STOP_PER_PRIEST,
  SUPPLY_BONUS_PER_KIND,
} from '../../../config/scoutingParties'
import type { GameState } from '../../../core/gameState'
import { SPELLS } from '../../../battle/magic/spells'
import type { SpellSchool } from '../../../battle/magic/spells'
import { weaponRules } from '../../../gear/gear'
import type { Adventurer } from '../../../heroes/adventurers'
import { emptySupplies, SUPPLY_KINDS, type ResourceKind, type Supplies, type SupplyKind } from '../../../map/resources'
import { offerFor } from '../expeditionBoard'
import { heroesOf } from './scoutingPower'
import type { ResourceAmounts, ScoutingParty } from './scoutingTypes'

/** The kinds of supply the party can use, in the resources' usual order. None for an empty party. */
export const usableSupplyKinds = (state: GameState, party: readonly string[]): SupplyKind[] => {
  const needs = heroesOf(state, party).map(needsPerStop)
  return SUPPLY_KINDS.filter((kind) => needs.some((need) => (need[kind] ?? 0) > 0))
}

/** "Enough" of each kind the party can use for this resource's card: every hero's need per stop, added up, times the card's stops. Nothing without a card. */
export const enoughSupplies = (state: GameState, resource: ResourceKind, party: readonly string[]): ResourceAmounts => {
  const offer = offerFor(state, resource)
  if (!offer) return {}
  const enough: ResourceAmounts = {}
  for (const need of heroesOf(state, party).map(needsPerStop)) {
    for (const kind of SUPPLY_KINDS) {
      const perStop = need[kind] ?? 0
      if (perStop > 0) enough[kind] = (enough[kind] ?? 0) + perStop * offer.stops
    }
  }
  return enough
}

/**
 * The chance the supplies add: SUPPLY_BONUS_PER_KIND for each kind with an "enough", times the share of
 * it that was sent (never more than all of it). A kind with no "enough" (nobody can use it) adds 0.
 */
export const supplyBonus = (enough: ResourceAmounts, sent: ResourceAmounts): number => {
  return Object.entries(enough).reduce((total, [kind, needed]) => {
    if (!needed || needed <= 0) return total
    const share = Math.min(1, Math.max(0, sent[kind as ResourceKind] ?? 0) / needed)
    return total + SUPPLY_BONUS_PER_KIND * share
  }, 0)
}

/** What the party took but didn't use, as a whole pile of supplies (0 for every kind it used up). */
export const spareSupplies = (party: ScoutingParty): Supplies => {
  const spare = emptySupplies()
  for (const kind of SUPPLY_KINDS) {
    const sent = party.supplies[kind] ?? 0
    spare[kind] = Math.max(0, sent - (party.enough[kind] ?? 0))
  }
  return spare
}

/** What one hero uses up each stop, by kind: ammo for their weapon, crystals and reverence for what they cast, food and medicine. */
const needsPerStop = (hero: Adventurer): Partial<Record<SupplyKind, number>> => {
  return {
    ...ammoPerStop(hero),
    ...(knowsSchool(hero, 'spell') ? { crystals: CRYSTALS_PER_STOP_PER_CASTER } : {}),
    ...(knowsSchool(hero, 'miracle') ? { reverence: REVERENCE_PER_STOP_PER_PRIEST } : {}),
    food: FOOD_PER_STOP_PER_HERO,
    medicine: MEDICINE_PER_STOP_PER_HERO,
  }
}

/** The ammo a hero's weapon uses each stop: arrows for a bow or crossbow, gunpowder for a gun (a mortar's more), or none. */
const ammoPerStop = (hero: Adventurer): Partial<Record<SupplyKind, number>> => {
  // weaponRules also reads a unique hero's own weapon (Noelani's twin pistols use gunpowder).
  const rules = weaponRules(hero)
  if (rules.ammo?.kind === 'arrows') return { arrows: ARROWS_PER_STOP_PER_ARCHER }
  // Only a mortar's shots arc over mountains, so that's how a mortar is told from a musket or pistols.
  if (rules.ammo?.kind === 'gunpowder') return { gunpowder: rules.arcs ? GUNPOWDER_PER_STOP_PER_MORTAR : GUNPOWDER_PER_STOP_PER_GUN }
  return {}
}

/** True if the hero knows at least one spell (or miracle) of this school. Vairess's Fae talents aren't spells, so they don't count. */
const knowsSchool = (hero: Adventurer, school: SpellSchool): boolean => {
  return hero.spells.some((spell) => SPELLS[spell]?.school === school)
}
