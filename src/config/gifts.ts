/**
 * Gifts config: money the admin gives players from the Admin tab (see economy/gifts.ts and worker/gifts.ts).
 */

/**
 * The longest a gift's count can be, in digits. 30 digits of red diamond is far more money than the
 * game can show; the limit only stops a mistyped wall of digits. The Worker and the game both use it.
 */
export const MAX_GIFT_DIGITS = 30

/**
 * How many picked-up gift ids a game remembers, so a gift handed over twice (if a sync is cut off
 * halfway) is only added once. The server forgets a gift once it's claimed, so a few is plenty.
 */
export const MAX_REMEMBERED_GIFTS = 100
