/**
 * The Mail keeps letters oldest first (each new one is added at the end).
 * The Mail screen shows each kind of letter newest first, so this picks out
 * one kind and turns its order around.
 */

/**
 * Only the letters `isKind` says yes to, newest first. filter() makes a new
 * list, so reverse() turns that copy around and never the list in the game state.
 * `letter is Kind` tells TypeScript that the letters kept are of that kind.
 */
export const newestFirst = <Letter, Kind extends Letter>(letters: readonly Letter[], isKind: (letter: Letter) => letter is Kind): Kind[] => {
  return letters.filter(isKind).reverse()
}
