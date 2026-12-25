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
/**
 * At most this many adventurers you pick go on one quest. Your own character always
 * goes too, on top of them. (The battle grid has a starting spot for each of them,
 * and one more for your character: PARTY_TILES in src/battle/setup/startingTiles.ts.)
 */
export const MAX_PARTY = 8
/** The chance that a quest also brings home one armory item (0.5 = 50%). */
export const LOOT_CHANCE = 0.5

/** After a choice, a party member at or below this share of their most HP (0.25 = a quarter) is called badly hurt. */
export const BADLY_HURT_SHARE = 0.25

/** A quest to clear a bandit camp pays this many times a normal quest's reward. */
export const CAMP_QUEST_REWARD_BONUS = 1.5

/** The tag an event gives a quest when the party helps travellers. Coming home with it makes a village grateful (see map/villageMoods.ts). */
export const HELPED_TRAVELLERS_TAG = 'helped_travellers'

/**
 * Stat rolls: a stat check inside an event ("if STR at least 5") is a roll, not a sure thing.
 * The best in the party at that stat rolls. Having exactly the needed stat gives this chance,
 * each point over or under moves it by STAT_ROLL_PER_POINT, and it stays between the floor and ceiling.
 * (A stat check that decides whether a choice shows at all stays sure.)
 */
export const STAT_ROLL_AT_NEED = 0.6
export const STAT_ROLL_PER_POINT = 0.1
export const STAT_ROLL_FLOOR = 0.05
export const STAT_ROLL_CEILING = 0.95
