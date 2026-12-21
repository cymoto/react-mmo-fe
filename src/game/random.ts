/**
 * Seeded random numbers: the same seed always gives the same rolls.
 *
 * The rules can't use Math.random, because then the same action could give
 * a different result each time (hard to test, and a multiplayer server and
 * the players' browsers would disagree). Instead the game state keeps a
 * "seed" number. Rolling the dice uses the seed and moves it on, and the
 * new seed is saved back into the state for the next roll.
 *
 * The math inside is a small, well-known generator called mulberry32.
 */

/** Rolls dice from a seed. Make one from state.seed, roll, then save dice.seed back into the state. */
export class SeededDice {
  /** The seed after every roll so far. Store this in the state when you're done rolling. */
  seed: number

  constructor(seed: number) {
    // ">>> 0" turns any number into a whole number from 0 to 4,294,967,295 (a 32-bit number).
    this.seed = seed >>> 0
  }

  /** A random number from 0 up to (but not including) 1, like Math.random. */
  next(): number {
    // Move the seed on by a fixed odd number, then scramble it.
    // Math.imul multiplies like 32-bit integers do in C or Java.
    this.seed = (this.seed + 0x6d2b79f5) >>> 0
    let mixed = this.seed
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296
  }

  /** A whole number from min to max, both included, like a die roll. */
  rollBetween(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1))
  }

  /** One item from the list, each equally likely. */
  pickFrom<T>(items: readonly T[]): T {
    return items[this.rollBetween(0, items.length - 1)]
  }
}
