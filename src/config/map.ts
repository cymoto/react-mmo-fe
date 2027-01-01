/**
 * World map config: the kingdom, the villages, convoys and raids.
 * Change a number here and the whole game picks it up.
 */
import { MILLISECONDS_PER_HOUR, MILLISECONDS_PER_MINUTE, SECONDS_PER_HOUR, SECONDS_PER_MINUTE } from '../core/timeUnits'


// --- The kingdom ---
/** The kingdom earns this much copper each second on its own, before any village sends any. */
export const BASE_COPPER_PER_SECOND = 1
/** Time away counts for at most this long (8 hours), so leaving for a week isn't worth a week. */
export const MAX_AWAY_SECONDS = 8 * SECONDS_PER_HOUR

// --- Where things are ---
/** The map is this many units wide and tall. Positions below are in these units. */
export const MAP_WIDTH = 100
export const MAP_HEIGHT = 70
/** The castle sits here, in the middle. */
export const KINGDOM_SPOT = { x: 50, y: 35 }
/** Where each village sits, one per village (so this also sets how many villages there are). */
export const VILLAGE_SPOTS = [
  { x: 18, y: 14 },
  { x: 82, y: 14 },
  { x: 88, y: 50 },
  { x: 50, y: 62 },
  { x: 12, y: 52 },
]
/** How wide the shore strip down the map's left edge is (n: "add a shore to the left with a port town"; guess). */
export const SHORE_WIDTH = 8
/** The port town sits on the shore, about halfway down (guess). */
export const PORT_SPOT = { x: 6, y: 34 }

// --- Unlocking towns (n: "a new game starts with 1 village"; see map/townUnlocks.ts) ---
/** A new game starts with this many villages open; the rest are locked until boss quests are won. */
export const VILLAGES_OPEN_AT_START = 1
/**
 * Which villages count first: the first VILLAGES_OPEN_AT_START of them are open at the start, and
 * the quest board names the locked ones in this order (each opens when its own quest is won, in any order):
 * - 'nearestCastleFirst': nearest the castle (KINGDOM_SPOT) first, by straight-line distance;
 *   two villages just as far go in VILLAGE_SPOTS order.
 * - 'spotOrder': the order of VILLAGE_SPOTS above.
 */
export const VILLAGE_UNLOCK_ORDER: 'nearestCastleFirst' | 'spotOrder' = 'nearestCastleFirst'

// --- Convoys ---
/** Each village sends a convoy this often, on the half hour (milliseconds: 30 minutes). */
export const CONVOY_EVERY_MS = 30 * MILLISECONDS_PER_MINUTE
/** A convoy spends this many seconds on the road to the kingdom (1.5 hours) before stables, whatever the road's length, so several are on a road at once. */
export const CONVOY_TRIP_SECONDS = 90 * SECONDS_PER_MINUTE
/** Each stable in a village keeps this share of its convoys' trip time (0.9 = 10% faster per stable)... */
export const STABLE_TRIP_KEEP = 0.9
/** ...but no convoy is ever faster than this (10 minutes). */
export const CONVOY_MIN_TRIP_SECONDS = 10 * SECONDS_PER_MINUTE

// --- Raids ---
/** The chance raiders hit a village each time its convoy is due to leave (0.1 = 10%)... */
export const VILLAGE_RAID_CHANCE = 0.1
/** ...and the chance raiders hit a convoy on its trip. */
export const ROAD_RAID_CHANCE = 0.1
// How much a garrison cuts the raid chance, and how a village beats off a raid
// with its troops, live in src/config/garrison.ts (GARRISON_LEVEL_RAID_KEEP and the auto-defense numbers).

// --- Bandit camps ---
/** Each time a village's convoy is due, bandits may set up camp on its road, if there's no camp there yet (0.02 = 2%)... */
export const BANDIT_CAMP_CHANCE = 0.02
/** ...and while a camp is there, this is added to the chance of a convoy on that road being robbed (before garrisons cut it). */
export const BANDIT_CAMP_ROAD_RAID = 0.3
/** How far along a village's road (from the castle) its bandit camp is drawn on the map: 0.6 = 60% of the way. */
export const CAMP_SHARE_OF_ROAD = 0.6

// --- Village moods: festivals, sicknesses and grateful villages ---
/** Each time a village's convoy is due, a village in no mood has this chance of a festival or a sickness (half each, before hospitals and community centers change them, see below)... */
export const VILLAGE_EVENT_CHANCE = 0.05
/**
 * ...and what each mood does: `output` multiplies what the village makes, `raids` multiplies
 * the chance of raids on the village and its road, and it lasts `lastsMs`.
 * A village is grateful after a quest party helped travellers on the road (see quests/questRun.ts).
 */
export const VILLAGE_MOODS = {
  festival: { name: 'Festival', output: 1.5, raids: 1, lastsMs: 2 * MILLISECONDS_PER_HOUR },
  sickness: { name: 'Sickness', output: 0.5, raids: 1, lastsMs: 2 * MILLISECONDS_PER_HOUR },
  grateful: { name: 'Grateful', output: 1.25, raids: 0.5, lastsMs: 4 * MILLISECONDS_PER_HOUR },
} as const
/**
 * Hospitals and community centers (n: "each one change by 5% cap at 10").
 * Each hospital in a village takes this share off that village's base chance of a sickness
 * (0.05 = 5%, so 10 hospitals make it half as likely)...
 */
export const HOSPITAL_SICKNESS_CUT = 0.05
/** ...each community center adds this share to its base chance of a festival (10 make it 1.5 times as likely)... */
export const COMMUNITY_CENTER_FESTIVAL_BOOST = 0.05
/** ...and only this many of each count: the 11th hospital or center changes nothing (so 50% at most). */
export const MOOD_BUILDINGS_COUNTED = 10

// --- The map's news ---
/** How many lines of map news (convoys arriving, raids) to keep. */
export const MAP_LOG_LINES = 8

// --- Village names ---
/** Village names are made from one start and one end, picked at random, like "Ash" + "ford". */
export const VILLAGE_NAME_STARTS = ['Ash', 'Bram', 'Cold', 'Dun', 'Elder', 'Fern', 'Glen', 'Holl', 'Iron', 'Kings', 'Lark', 'Mill', 'North', 'Oak', 'Red', 'Stone', 'Thorn', 'West', 'Wil', 'Yarrow']
export const VILLAGE_NAME_ENDS = ['ford', 'by', 'wick', 'stead', 'ham', 'dale', 'mere', 'brook', 'field', 'holm', 'ton', 'well']
