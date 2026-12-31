/**
 * The port town: its buildings, the ships it builds, its sailors and riflemen, trade
 * trips from the Merchant Corps, the pirates who attack at sea and in port, and the
 * wall cannons that guard the beach.
 *
 * n's plan (Dec 25): a shore on the left of the main map with a port town that has only
 * port buildings. The Shipyard builds ships (with a build time) and hires sailors and
 * riflemen. The Merchant Corps sends trade trips: pick the cargo, the ships and their crew,
 * "Go trade", and 24 hours later the cargo comes back 1.1 times over. Each hour of a trip
 * brings a fight with pirates; a fleet stronger than the pirates wins by itself, otherwise
 * the trip stops at sea until the player fights it out. Pirates also raid the port twice a
 * day; the port's wall cannons and the ships in port defend it.
 *
 * Numbers marked "guess" are first guesses, easy to tune. Prices go through priced()
 * (5x, see economy.ts) like every other price.
 */
import { priced } from './economy'

// ---------------------------------------------------------------------------
// Ship kinds
// ---------------------------------------------------------------------------

/** Who sails a kind of ship: the player's port builds the first three, pirates sail the rest. */
export type ShipOwner = 'player' | 'pirate'

/**
 * One kind of ship.
 * - cannons: how many it carries in all, half on each side (n: Escort 4, Ship of the Line 8;
 *   pirates: Skiff 2, Skirmisher 4, Raider 6). A Transport has none.
 * - hull: hull points; at 0 it sinks (guess).
 * - move: how many tiles it sails a turn (guess; the Ship of the Line is slow, the Skiff very fast).
 * - maxCrew / maxRiflemen: the most sailors and riflemen it can carry (guess).
 * - pirateCrew / pirateRiflemen: what a pirate ship of this kind sails with (pirates only, guess).
 * - price, buildHours: what the Shipyard charges and how long it takes (player ships only, guess).
 * - fleetPoints: how much of a pirate fleet's challenge rating one ship of this kind uses up (pirates only, guess).
 */
export interface ShipKindInfo {
  name: string
  owner: ShipOwner
  cannons: number
  hull: number
  move: number
  maxCrew: number
  maxRiflemen: number
  price?: number
  buildHours?: number
  pirateCrew?: number
  pirateRiflemen?: number
  fleetPoints?: number
}

export const SHIP_KINDS = {
  // Riflemen only, no cannons (n). Quick and roomy for riflemen.
  transport: { name: 'Transport', owner: 'player', cannons: 0, hull: 16, move: 5, maxCrew: 3, maxRiflemen: 10, price: priced(20_000), buildHours: 2 },
  // 4 cannons and riflemen (n).
  escort: { name: 'Escort', owner: 'player', cannons: 4, hull: 22, move: 4, maxCrew: 6, maxRiflemen: 4, price: priced(40_000), buildHours: 4 },
  // Slow and tanky, 8 cannons and 12 riflemen (n; it was 6).
  'ship-of-the-line': { name: 'Ship of the Line', owner: 'player', cannons: 8, hull: 45, move: 2, maxCrew: 10, maxRiflemen: 12, price: priced(100_000), buildHours: 8 },
  // Pirates (n): a small, very fast ship with only 2 cannons and lots of riflemen.
  skiff: { name: 'Skiff', owner: 'pirate', cannons: 2, hull: 10, move: 6, maxCrew: 3, maxRiflemen: 8, pirateCrew: 3, pirateRiflemen: 6, fleetPoints: 1 },
  // Pirates (n): 4 cannons.
  skirmisher: { name: 'Skirmisher', owner: 'pirate', cannons: 4, hull: 20, move: 4, maxCrew: 5, maxRiflemen: 4, pirateCrew: 5, pirateRiflemen: 3, fleetPoints: 2 },
  // Pirates (n): 6 cannons.
  raider: { name: 'Raider', owner: 'pirate', cannons: 6, hull: 30, move: 3, maxCrew: 7, maxRiflemen: 5, pirateCrew: 7, pirateRiflemen: 4, fleetPoints: 3 },
} as const satisfies Record<string, ShipKindInfo>

/** A ship kind's id, like 'escort'. */
export type ShipKind = keyof typeof SHIP_KINDS

/** Every ship kind id. */
export const SHIP_KIND_IDS = Object.keys(SHIP_KINDS) as ShipKind[]

/** The kinds the player's Shipyard builds, in the order its screen lists them. */
export const PLAYER_SHIP_KINDS = SHIP_KIND_IDS.filter((kind) => SHIP_KINDS[kind].owner === 'player')

/** The kinds pirates sail. */
export const PIRATE_SHIP_KINDS = SHIP_KIND_IDS.filter((kind) => SHIP_KINDS[kind].owner === 'pirate')

/**
 * Sailing and firing (n: "1 sailor minimum per ship but to fire a canon must have 1 sailor per
 * canon to be fired e.g. if there's only 2 crew 1 pilots so u can only shoot 1 canon per turn"):
 * a ship needs SAILORS_TO_SAIL sailors to move at all, and every cannon it fires in a turn needs
 * one more sailor than that.
 */
export const SAILORS_TO_SAIL = 1

// ---------------------------------------------------------------------------
// The port's buildings and people
// ---------------------------------------------------------------------------

/** The port buildings. The port has one of each at most (guess); wall cannons are counted. */
export const PORT_BUILDINGS = {
  shipyard: { name: 'Shipyard', price: priced(100_000) },
  merchantCorps: { name: 'Merchant Corps', price: priced(100_000) },
} as const

/** A port building's id. */
export type PortBuildingKind = keyof typeof PORT_BUILDINGS

/** What the Shipyard charges to hire one sailor and one rifleman (guess). They have no upkeep (guess). */
export const SAILOR_PRICE = priced(500)
export const SEA_RIFLEMAN_PRICE = priced(1_000)
/** The most of one role (sailors or riflemen) the Shipyard's hire stepper goes up to in one go. */
export const MOST_HIRED_AT_ONCE = 99

/**
 * One wall cannon on the beach wall (guess price). A port can have at most one per row of the
 * naval map (n), so the most is SEA_ROWS (see naval.ts); in a raid they line the wall at random, one per row.
 */
export const WALL_CANNON_PRICE = priced(25_000)
/** A wall cannon's hull points: shots at the wall can knock it out (guess). */
export const WALL_CANNON_HP = 12
/** How far a wall cannon fires, straight out to sea along its row (guess, like a ship's broadside). */
export const WALL_CANNON_RANGE = 6

// ---------------------------------------------------------------------------
// Trade trips (the Merchant Corps)
// ---------------------------------------------------------------------------

/**
 * How many pirate fleets the Merchant Corps panel rolls (with fixed seeds) to show how strong a typical
 * one is before a trip sails (see ui/port/tripDanger.ts). More is steadier but slower to work out.
 */
export const TYPICAL_FLEET_ROLLS = 20

/** How long a trade trip takes (n: 24 hours). It doesn't sail on the map. */
export const TRADE_TRIP_HOURS = 24
/** What comes back: each resource sent, times this, rounded down (n: 1.1x, "make it configurable"). */
export const TRADE_RETURN_SHARE = 1.1
/** How often pirates come at a trip at sea (n: 1 fight per hour). */
export const SEA_FIGHT_EVERY_HOURS = 1

/**
 * How dangerous a trip is (n: "add a multiplier to the whole value of the cargo and then round
 * down to get a challenge rating"): challenge rating = floor(cargo value in copper x this).
 * The value of each resource is its trade value (RESOURCE_VALUES in mail.ts). Guess: 1 per 50,000 copper.
 * A rating of 0 means the pirates leave that trip alone.
 */
export const CARGO_CR_PER_COPPER = 1 / 50_000
/** The most ships a pirate fleet has, whatever its rating (guess; the sea is only so big). */
export const PIRATE_FLEET_MAX_SHIPS = 6

/**
 * Strength, to decide whether a fight settles itself (n: "Assign strength value based on ships +
 * how many crew + rifleman per ship. If a combat scenario is weaker then auto resolve win"):
 * each ship is worth SHIP_STRENGTH_PER_CANNON a cannon plus SHIP_STRENGTH_PER_HULL a hull point,
 * plus STRENGTH_PER_SAILOR and STRENGTH_PER_RIFLEMAN for who's aboard (guesses).
 */
export const SHIP_STRENGTH_PER_CANNON = 1
export const SHIP_STRENGTH_PER_HULL = 0.1
export const STRENGTH_PER_SAILOR = 0.5
export const STRENGTH_PER_RIFLEMAN = 0.5

// ---------------------------------------------------------------------------
// Pirate raids on the port
// ---------------------------------------------------------------------------

/** How many times pirates raid the port in 24 hours (n: 2). */
export const PORT_RAIDS_PER_DAY = 2
/** A raid's challenge rating is worked out like a trip's, from the value of the port's stockpile, but never below this (guess). */
export const PORT_RAID_MIN_CR = 1
