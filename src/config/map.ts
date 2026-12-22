/**
 * World map config: the kingdom, the villages, convoys and raids.
 * Change a number here and the whole game picks it up.
 */

// --- The kingdom ---
/** The kingdom earns this much copper each second on its own, before any village sends any. */
export const BASE_COPPER_PER_SECOND = 1
/** Time away counts for at most this long (8 hours), so leaving for a week isn't worth a week. */
export const MAX_AWAY_SECONDS = 8 * 60 * 60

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

// --- Convoys ---
/** Each village sends a convoy this often, on the half hour (milliseconds: 30 minutes). */
export const CONVOY_EVERY_MS = 30 * 60 * 1000
/** A convoy spends this many seconds on the road to the kingdom (1.5 hours) before stables, whatever the road's length, so several are on a road at once. */
export const CONVOY_TRIP_SECONDS = 90 * 60
/** Each stable in a village keeps this share of its convoys' trip time (0.9 = 10% faster per stable)... */
export const STABLE_TRIP_KEEP = 0.9
/** ...but no convoy is ever faster than this (10 minutes). */
export const CONVOY_MIN_TRIP_SECONDS = 10 * 60

// --- Raids ---
/** The chance raiders hit a village each time its convoy is due to leave (0.1 = 10%)... */
export const VILLAGE_RAID_CHANCE = 0.1
/** ...and the chance raiders hit a convoy on its trip. */
export const ROAD_RAID_CHANCE = 0.1
/** Each garrison in a village keeps this share of the raid chance (0.8 = cuts it by a fifth), for the village and its road. */
export const GARRISON_RAID_KEEP = 0.8
/** A raided village beats the raiders off this often (0.2 = 20%)... */
export const DEFENSE_BASE = 0.2
/** ...plus this much for every 100 items it has stored... */
export const DEFENSE_PER_100_STORED = 0.01
/** ...up to this much (0.8 = 80%). */
export const DEFENSE_MAX = 0.8
/** When counting what a village has stored, this much copper counts as one item (100 copper = 1 bronze). */
export const COPPER_PER_STORED_ITEM = 100

// --- Bandit camps ---
/** Each time a village's convoy is due, bandits may set up camp on its road, if there's no camp there yet (0.02 = 2%)... */
export const BANDIT_CAMP_CHANCE = 0.02
/** ...and while a camp is there, this is added to the chance of a convoy on that road being robbed (before garrisons cut it). */
export const BANDIT_CAMP_ROAD_RAID = 0.3

// --- Village moods: festivals, sicknesses and grateful villages ---
/** Each time a village's convoy is due, a village in no mood has this chance of a festival or a sickness (half each)... */
export const VILLAGE_EVENT_CHANCE = 0.05
/**
 * ...and what each mood does: `output` multiplies what the village makes, `raids` multiplies
 * the chance of raids on the village and its road, and it lasts `lastsMs`.
 * A village is grateful after a quest party helped travellers on the road (see quests/questRun.ts).
 */
export const VILLAGE_MOODS = {
  festival: { name: 'Festival', output: 1.5, raids: 1, lastsMs: 2 * 60 * 60 * 1000 },
  sickness: { name: 'Sickness', output: 0.5, raids: 1, lastsMs: 2 * 60 * 60 * 1000 },
  grateful: { name: 'Grateful', output: 1.25, raids: 0.5, lastsMs: 4 * 60 * 60 * 1000 },
} as const

// --- The map's news ---
/** How many lines of map news (convoys arriving, raids) to keep. */
export const MAP_LOG_LINES = 8

// --- Village names ---
/** Village names are made from one start and one end, picked at random, like "Ash" + "ford". */
export const VILLAGE_NAME_STARTS = ['Ash', 'Bram', 'Cold', 'Dun', 'Elder', 'Fern', 'Glen', 'Holl', 'Iron', 'Kings', 'Lark', 'Mill', 'North', 'Oak', 'Red', 'Stone', 'Thorn', 'West', 'Wil', 'Yarrow']
export const VILLAGE_NAME_ENDS = ['ford', 'by', 'wick', 'stead', 'ham', 'dale', 'mere', 'brook', 'field', 'holm', 'ton', 'well']
