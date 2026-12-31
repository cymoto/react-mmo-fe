/**
 * Expeditions (n): trips out for one resource, from the Expeditions tab. This file has the shapes
 * an expedition's data takes. The numbers are in src/quests/kinds/data/expeditions.json, and the
 * rules live beside this file:
 *
 *   expeditionBoard.ts     the board: one card for each resource, and a new card when one is taken
 *   expeditionStart.ts     starting a trip with a party (it takes the quest slot)
 *   expeditionEvents.ts    which story events a trip meets: site events, haul events and the usual ones
 *   expeditionSites.ts     what's inside a site (rolled in secret), and what Wisdom shows of it
 *   expeditionStops.ts     setting up each stop (the last is the haul event), and showing a scouted site again
 *   expeditionBattle.ts    a fight a choice started: setting it up, and the haul bonus for winning it
 *   expeditionContinue.ts  "Continue": into a fight, back to a scouted site, on to the next stop, or home
 *   expeditionHome.ts      coming home: the haul to the kingdom, experience, the result
 *   expeditionCheck.ts     the story data check for expedition events
 *   scouting/              scouting parties: heroes sent on a card without you, nothing played (see scouting/scoutingTypes.ts)
 *
 * Story effects change an expedition as it goes (see story/consequences/expeditionConsequences.ts),
 * so the run lives on the story's run (StoryRun.expedition), and ActiveQuest has it too.
 * Like every quest, it's plain data (no classes, no functions inside), so it saves with the game.
 */
import type { ExpeditionRisk } from '../kinds/expeditionKind'
import type { ResourceKind } from '../../map/resources'
import type { SetEnemy } from '../../uniqueHeroes/quests/questTypes'
import type { StoryChoice } from '../story/types'

export type { ExpeditionRisk } from '../kinds/expeditionKind'

/** One card on the board, as saved: the resource, its risk, how many stops, and the trip's own dice seed. */
export interface ExpeditionOffer {
  resource: ResourceKind
  risk: ExpeditionRisk
  stops: number
  seed: number
}

/** The board: one offer for each resource, and how many offers have been rolled (for the next one's seed). Saved in the game state. */
export interface ExpeditionBoard {
  offers: ExpeditionOffer[]
  rolled: number
}

/** A card as the screen shows it (see expeditionsOnOffer). */
export interface ExpeditionCard {
  resource: ResourceKind
  risk: ExpeditionRisk
  /** How much of the resource the trip brings home before any bonus (copper for copper). */
  haul: number
  stops: number
  title: string
}

/** What a site holds, rolled in secret when its event comes up: the kind (like "dragon"), who you'd fight, and the bonus. */
export interface SiteRoll {
  /** The name of what's inside, from "insides" in expeditions.json, like "dragon" or "empty". */
  inside: string
  /** Who the party fights there, like "the fire drakes". */
  foe: string
  /** One entry per enemy, in the order they stand. Empty when nobody is inside. */
  enemies: SetEnemy[]
  /** The haul goes up by this percent for beating them (half for sneaking past). */
  bonusPercent: number
}

/** A fight a choice started, which begins when the player presses "Continue". */
export interface ExpeditionFight {
  foe: string
  enemies: SetEnemy[]
  /** How it starts: "ambush" (the enemies move first) and/or "headstart" (the enemies lose their first turn). */
  start: string[]
  /** The haul goes up by this percent if the party wins. */
  bonusPercent: number
}

/** An expedition under way (StoryRun.expedition, and so ActiveQuest.expedition). */
export interface ExpeditionRun {
  resource: ResourceKind
  risk: ExpeditionRisk
  /** What the trip brings home before any bonus: the card's haul. */
  baseHaul: number
  /** Every percent the haul went up (or down) by on the way: won fights, sneaking, events. */
  haulPercent: number
  /** What's inside the site at this stop, or null (no site, or it's been dealt with). */
  site: SiteRoll | null
  /** True once the party scouted this stop's site: it unlocks "Sneak past" and "Go in ready". */
  scouted: boolean
  /** A fight a choice started, to begin on "Continue", or null. It stays while the fight is on. */
  fight: ExpeditionFight | null
  /** True after scouting: "Continue" shows this same site again, with the choices scouting unlocked. */
  again: boolean
  /** The site event's choices before the party's checks took any out, so they can be checked again after scouting. */
  siteChoices: StoryChoice[]
}
