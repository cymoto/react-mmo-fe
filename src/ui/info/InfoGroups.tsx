/**
 * A long Info section split into groups (the quest events): a search box on
 * top, then one fold-out group per heading. A <details> element is the
 * browser's own fold-out box: its <summary> line is always shown, and
 * clicking it opens or closes the rest.
 */
import { useState } from 'react'
import { groupsMatching } from '../../info/entrySearch'
import type { InfoGroup, InfoSection } from '../../info/encyclopedia'
import { InfoCard } from './InfoCard'

/** The search box and the groups that match it. While searching, every group with a match is open. */
export const InfoGroups = ({ groups, art, label }: { groups: InfoGroup[]; art: InfoSection['art']; label: string }) => {
  // What's typed in the search box. useState keeps it between redraws.
  const [search, setSearch] = useState('')
  const shown = groupsMatching(groups, search)
  const searching = search.trim() !== ''
  return (
    <>
      <input
        type="search"
        className="info-search"
        placeholder="Search by name, text, choice, villain..."
        aria-label={`Search ${label}`}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {shown.length === 0 && <p className="shop-detail">Nothing matches.</p>}
      {shown.map((group) => (
        // The key changes when a search starts or stops, so React makes the group anew,
        // opening it for the search (or closing it again after).
        <details key={`${group.id}-${searching}`} className="info-group" open={searching}>
          <summary>
            {group.title} <span className="info-group-count">({group.entries.length})</span>
          </summary>
          {group.intro && <p className="shop-detail">{group.intro}</p>}
          <ul className="shop-list">
            {group.entries.map((entry) => (
              <InfoCard key={entry.id} entry={entry} art={art} />
            ))}
          </ul>
        </details>
      ))}
    </>
  )
}
