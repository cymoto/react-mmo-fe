/**
 * Coins: the game keeps all money as one number of copper.
 * These helpers split that number into the four coins for showing on screen.
 *
 *   100 copper = 1 bronze
 *   100 bronze = 1 silver
 *   100 silver = 1 gold
 */

/** How many of one coin make one of the next coin up. */
export const COINS_PER_NEXT_COIN = 100

/** Coin names from biggest to smallest. */
export const COIN_NAMES = ['gold', 'silver', 'bronze', 'copper'] as const

export type CoinName = (typeof COIN_NAMES)[number]

/** An amount of money split into coins, like { gold: 0, silver: 2, bronze: 15, copper: 40 }. */
export type CoinPurse = Record<CoinName, number>

/** Splits a copper total into gold, silver, bronze and copper. */
export function splitIntoCoins(totalCopper: number): CoinPurse {
  // Work upward from the smallest coin: whatever doesn't make a full
  // next coin stays behind, and the rest carries up to the next coin.
  const copper = totalCopper % COINS_PER_NEXT_COIN
  const totalBronze = Math.floor(totalCopper / COINS_PER_NEXT_COIN)

  const bronze = totalBronze % COINS_PER_NEXT_COIN
  const totalSilver = Math.floor(totalBronze / COINS_PER_NEXT_COIN)

  const silver = totalSilver % COINS_PER_NEXT_COIN
  const gold = Math.floor(totalSilver / COINS_PER_NEXT_COIN)

  return { gold, silver, bronze, copper }
}

/** Writes an amount as text, like "2 silver 15 bronze 40 copper". Zero coins are left out. */
export function formatCoins(totalCopper: number): string {
  const purse = splitIntoCoins(totalCopper)
  const parts = COIN_NAMES.filter((name) => purse[name] > 0).map((name) => `${purse[name]} ${name}`)
  return parts.length > 0 ? parts.join(' ') : '0 copper'
}
