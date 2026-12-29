/**
 * Small helpers for turning numbers into words on the screens, like
 * "3 convoys" or "12.5%".
 */

/** "1 convoy" or "3 convoys". Pass `many` for words that don't just add an "s" ("convoy was" / "convoys were"). */
export const countOf = (count: number, one: string, many = `${one}s`): string => {
  return `${count} ${count === 1 ? one : many}`
}

/** A chance from 0 to 1 as a percent with at most one decimal place: 0.125 -> "12.5%", 0.5 -> "50%". */
export const formatPercent = (chance: number): string => {
  return `${Math.round(chance * 1000) / 10}%`
}

/** "7" when both ends of a range match, otherwise "5-7". */
export const rangeText = (min: number, max: number): string => {
  return min === max ? String(min) : `${min}-${max}`
}
