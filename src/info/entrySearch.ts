/**
 * The search box on long Info sections (like the quest events): keeps the
 * entries whose name or facts hold the text typed, ignoring capital letters.
 */
import type { InfoEntry, InfoGroup } from './infoEntry'

/** The entries whose name or any fact holds the search text. An empty search keeps them all. */
export const matchingEntries = (entries: readonly InfoEntry[], search: string): InfoEntry[] => {
  const wanted = search.trim().toLowerCase()
  if (wanted === '') return [...entries]
  return entries.filter((entry) => [entry.name, ...entry.facts].some((text) => text.toLowerCase().includes(wanted)))
}

/** The groups with at least one match, each with only its matching entries. */
export const groupsMatching = (groups: readonly InfoGroup[], search: string): InfoGroup[] => {
  return groups.map((group) => ({ ...group, entries: matchingEntries(group.entries, search) })).filter((group) => group.entries.length > 0)
}
