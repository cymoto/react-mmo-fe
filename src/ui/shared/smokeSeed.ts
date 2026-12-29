/**
 * A fixed seed for the smoke tests (see smoke/README.md).
 *
 * The game's dice are seeded: the same seed always rolls the same village names,
 * quests, terrain and enemy moves. Normally a new game is seeded with the clock and
 * each playground battle with Math.random, so every run is different. The smoke
 * tests open the page as `/?seed=123` instead, so every run plays the same game.
 *
 * It only works on the dev server (`npm run dev`, which the smoke tests start):
 * `import.meta.env.DEV` is false in the built game, so the live site ignores the
 * address and nothing changes for players. Even when it's read, it only picks the
 * dice for a brand-new game or a playground battle; it never touches a saved game.
 */

/** The seed in an address's query part (like "?seed=42"), or null when there is none or it isn't a whole number from 0 up. */
export const seedFromSearch = (search: string): number | null => {
  const text = new URLSearchParams(search).get('seed')
  if (text === null || !/^\d+$/.test(text)) return null
  return Number(text)
}

/** The smoke tests' seed from the page's address, or null (always null outside the dev server). */
export const smokeSeed = (): number | null => {
  // Vite swaps import.meta.env.DEV for true or false when it builds the page.
  if (!import.meta.env.DEV || typeof window === 'undefined') return null
  return seedFromSearch(window.location.search)
}
