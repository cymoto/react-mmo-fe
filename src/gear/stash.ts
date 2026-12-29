/**
 * Small helpers for a stash: the list of gear (or amulets) the kingdom owns
 * that no one is wearing. A stash can hold more than one of the same thing.
 */

/**
 * The list with the first copy of this item taken out (there can be more than one).
 * The caller checks the item is there first. `<T>` means it works for a list of any kind of item.
 */
export const removeOne = <T>(stash: readonly T[], item: T): T[] => {
  const index = stash.indexOf(item)
  return [...stash.slice(0, index), ...stash.slice(index + 1)]
}
