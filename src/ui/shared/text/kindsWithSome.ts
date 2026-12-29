/**
 * Picks out only the kinds of something there's any of, so a line like
 * "Carrying: [arrow] 12 [crystal] 3" skips the kinds a convoy has none of.
 */

/** The kinds (in the order given) whose amount is above 0. */
export const kindsWithSome = <Kind extends string>(kinds: readonly Kind[], amountOf: (kind: Kind) => number): Kind[] => {
  return kinds.filter((kind) => amountOf(kind) > 0)
}
