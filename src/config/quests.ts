/**
 * Quests config: the quest board, rewards and the party.
 * Change a number here and the whole game picks it up.
 */

/** How many quests the board shows. */
export const QUEST_BOARD_SIZE = 3
/** A quest has this many stops, from fewest to most. */
export const QUEST_STOPS_MIN = 3
export const QUEST_STOPS_MAX = 5
/** What each stop is worth when the party comes home: copper (1,000 = 10 bronze), and experience for each member. */
export const COPPER_PER_STOP = 1_000
export const EXPERIENCE_PER_STOP = 40
/** At most this many adventurers go on one quest. */
export const MAX_PARTY = 4
/** The chance that a quest also brings home one armory item (0.5 = 50%). */
export const LOOT_CHANCE = 0.5
