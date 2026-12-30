/**
 * Aid quests config (n): "[a kingdom] needs aid". One aid quest sits on the quest
 * board at a time, and a new one rolls every AID_QUEST_EVERY_HOURS. Each needs some food
 * and some medicine, carried by convoy carts (ground), by your transports at the port
 * (naval), or by sea first and then over land (both). The rules are in src/quests/aid/.
 *
 * Every number marked "guess" is a first guess, easy to dial up or down.
 */

/** Hours between new aid quests on the board (n: "every few hours"; guess 3). A new one replaces the one waiting. */
export const AID_QUEST_EVERY_HOURS = 3

/** Each aid quest needs between these amounts of food, and the same of medicine, each rolled on its own (n: 50 to 500). */
export const AID_CARGO_MIN = 50
export const AID_CARGO_MAX = 500
/** Rolled amounts are whole tens, like 120 or 340 (guess, so the numbers read easily). */
export const AID_CARGO_ROUNDING = 10

/**
 * Every AID_CARGO_STEP of cargo (food and medicine together) above the smallest aid quest
 * (AID_CARGO_MIN of each) is one "step": it raises the reward and the enemies (n: "each extra 100").
 */
export const AID_CARGO_STEP = 100

/**
 * The reward, paid in copper (1 gold = 1,000,000 copper; see config/money.ts). n: "raises the gold
 * reward". Guess: 25 silver (a quarter gold) for the smallest, and 5 silver more for each step,
 * so the biggest (9 steps) pays 70 silver.
 */
export const AID_BASE_REWARD_COPPER = 250_000
export const AID_REWARD_PER_STEP_COPPER = 50_000

/** Experience each party member gets per stop, like a usual quest (EXPERIENCE_PER_STOP in quests.ts; guess the same 40). */
export const AID_EXPERIENCE_PER_STOP = 40

/**
 * How tough the enemies are. The challenge rating (CR, see challengeRating.ts) makes every
 * enemy's stats grow; the convoy strength (see fights.ts and battle/garrison/fightLineup.ts)
 * brings more raiders to each convoy battle; the pirate rating buys pirate ships at sea
 * (see naval/fleets/pirateFleets.ts: a Skiff costs 1, a Skirmisher 2, a Raider 3).
 * Each step adds the "per step" amount (guesses). The CR is rounded down, so 0.5 means +1 CR every 2 steps.
 */
export const AID_BASE_CHALLENGE_RATING = 1
export const AID_CHALLENGE_RATING_PER_STEP = 0.5
export const AID_BASE_CONVOY_STRENGTH = 1
export const AID_CONVOY_STRENGTH_PER_STEP = 0.5
export const AID_BASE_PIRATE_RATING = 2
export const AID_PIRATE_RATING_PER_STEP = 1

/** How an aid quest travels (n): over land, by sea, or by sea first and then over land. */
export type AidRoute = 'ground' | 'naval' | 'both'

/** The routes an aid quest can roll once the port town is open (before that, only 'ground'; guess). */
export const AID_ROUTES: readonly AidRoute[] = ['ground', 'naval', 'both']

/** One stop of an aid quest: a story event, a convoy battle on the road, or a pirate fight at sea. */
export type AidStopKind = 'event' | 'convoy' | 'sea'

/**
 * Each route's stops, in order (guesses; n: "2 pirate sea fights on the way" for naval, and
 * "both: sail the first half, then the heroes take the cargo overland" for the convoy battles).
 * Every battle on the road is a convoy defense; there's no boss at the end.
 * Every plan starts with an event (the quest board's Start sets one up; a test checks this).
 */
export const AID_STOP_PLANS: Record<AidRoute, readonly AidStopKind[]> = {
  ground: ['event', 'convoy', 'event', 'convoy'],
  naval: ['event', 'sea', 'event', 'sea'],
  both: ['event', 'sea', 'sea', 'event', 'convoy', 'convoy'],
}

/** The words on an aid quest's board card for each route. */
export const AID_ROUTE_LABELS: Record<AidRoute, string> = {
  ground: 'Ground',
  naval: 'Naval',
  both: 'Naval and ground',
}
