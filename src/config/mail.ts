/**
 * Mail config: trade offers that other kingdoms send to the player.
 * Change a number here and the whole game picks it up.
 */
import { MILLISECONDS_PER_HOUR, MILLISECONDS_PER_MINUTE } from '../core/timeUnits'
import type { ResourceKind } from '../map/resources'

// --- When offers arrive ---
/** Every 30 minutes on the game's clock, another kingdom may send a trade offer... */
export const TRADE_OFFER_EVERY_MS = 30 * MILLISECONDS_PER_MINUTE
/** ...with this chance (0.5 = half the time)... */
export const TRADE_OFFER_CHANCE = 0.5
/** ...unless this many offers are already waiting in the inbox. */
export const MAX_OPEN_TRADE_OFFERS = 5
/** An offer is taken back (and leaves the inbox) this long after it was sent (2 hours). */
export const TRADE_OFFER_LIFETIME_MS = 2 * MILLISECONDS_PER_HOUR

// --- What things are worth ---
/**
 * What one of each resource is worth, counted in copper. Trades are sized
 * with these, so both sides of an offer are worth about the same.
 *
 * They come from the village buildings (src/config/buildings.ts): what a
 * building costs for what it makes each second, next to a copper mine.
 * A fletcher costs as much as a mine but makes a tenth as much, so an arrow is worth 10 copper.
 */
export const RESOURCE_VALUES: Record<ResourceKind, number> = {
  copper: 1,
  arrows: 10,
  reverence: 15,
  crystals: 20,
  gunpowder: 30,
  // A farm costs what a fletcher costs and makes as much, so food is worth what an arrow is.
  food: 10,
  // An apothecary costs what an alchemist costs and makes as much, so medicine is worth what gunpowder is.
  medicine: 30,
}

// --- How big and how fair offers are ---
/** What the kingdom asks for is worth at least this much copper (5 bronze)... */
export const TRADE_VALUE_MIN = 500
/** ...and at most this much (50 bronze). So nobody offers 1 copper for a million gunpowder. */
export const TRADE_VALUE_MAX = 5000
/**
 * What they give is worth this share of what they ask for, from the lowest
 * (0.8 = a bit less, a poor deal for you) to the highest (1.3 = a good deal for you).
 */
export const TRADE_FAIRNESS_MIN = 0.8
export const TRADE_FAIRNESS_MAX = 1.3

// --- Kingdom names ---
/** Other kingdoms' names are made from one start and one end, picked at random, like "Val" + "dor". */
export const KINGDOM_NAME_STARTS = ['Val', 'Mor', 'Ost', 'Kar', 'Eld', 'Bel', 'Dra', 'Sar', 'Thal', 'Vey', 'Ar', 'Brun', 'Cael', 'Gor', 'Lys']
export const KINGDOM_NAME_ENDS = ['dor', 'mark', 'heim', 'gard', 'oria', 'vale', 'reach', 'mont', 'wyn', 'hold']
