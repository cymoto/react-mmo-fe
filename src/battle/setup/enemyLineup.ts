/**
 * Which minions fight in a quest battle: picked by the villain's tags, one
 * more than the party's size, then changed by quest events ("spawn"/"remove").
 */
import { DEFAULT_MINIONS, isEnemyKind, MINIONS_BY_TAG } from '../enemies/enemies'

/**
 * Which minions fight, as a list of enemy kinds: one more than the party's
 * size, from the villain's most specific tag, then changed by quest events. `changes` is
 * like { bone_hound: 2, skeleton: -1 }. Unknown kinds are skipped.
 *
 * Extra enemies are added first, then fewer are taken away: that kind first
 * (from the front), and if there aren't enough of that kind, other minions
 * from the back. So "2 fewer enemies" always means 2 fewer, whatever the villain brings.
 */
export const enemyLineup = (villainTags: readonly string[], partySize: number, changes: Record<string, number>): string[] => {
  // Counts come from saved quest data, so only whole numbers are used: 1.5 is 1, and NaN or endless counts are skipped.
  const known = Object.entries(changes)
    .filter(([kind, count]) => isEnemyKind(kind) && Number.isFinite(count))
    .map(([kind, count]) => [kind, Math.trunc(count)] as const)
  let lineup = startingLineup(minionPool(villainTags), partySize + 1)
  for (const [kind, count] of known) if (count > 0) lineup = [...lineup, ...Array(count).fill(kind)]
  for (const [kind, count] of known) if (count < 0) lineup = removeMinions(lineup, kind, -count)
  return lineup
}

/** The minion kinds a villain brings: the list for their last (most specific) tag that has one, or the default undead. */
const minionPool = (villainTags: readonly string[]): string[] => {
  // Tags go from general ("undead") to specific ("sea"), so look from the end.
  return [...villainTags].reverse().map((tag) => MINIONS_BY_TAG[tag]).find((list) => list) ?? DEFAULT_MINIONS
}

/** `count` minions taken from the pool in order, going round again from the start if the pool runs out. */
const startingLineup = (pool: readonly string[], count: number): string[] => {
  return Array.from({ length: count }, (_, index) => pool[index % pool.length])
}

/** The list with `count` minions taken out: `kind` first, from the front, then any others from the back. */
const removeMinions = (lineup: string[], kind: string, count: number): string[] => {
  let stillToRemove = count
  const withoutKind = lineup.filter((item) => {
    if (item === kind && stillToRemove > 0) {
      stillToRemove--
      return false
    }
    return true
  })
  // Not enough of that kind: take the rest from the back.
  return withoutKind.slice(0, Math.max(0, withoutKind.length - stillToRemove))
}
