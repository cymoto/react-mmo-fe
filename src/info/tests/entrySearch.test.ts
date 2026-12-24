import { describe, expect, it } from 'vitest'
import { groupsMatching, matchingEntries } from '../entrySearch'

const wolves = { id: 'a', name: 'Hungry wolves', facts: ['Choice: Feed them'] }
const shrine = { id: 'b', name: 'Wayside shrine', facts: ['Choice: Bless the shrine (needs Faith 5)'] }

describe('entry search', () => {
  it('keeps every entry when the search is empty or only spaces', () => {
    expect(matchingEntries([wolves, shrine], '  ')).toEqual([wolves, shrine])
  })

  it('finds words in the name or any fact, whatever the case', () => {
    expect(matchingEntries([wolves, shrine], 'WOLVES')).toEqual([wolves])
    expect(matchingEntries([wolves, shrine], 'faith 5')).toEqual([shrine])
  })

  it('keeps only the groups with a match, each with only its matching entries', () => {
    const groups = [
      { id: 'g1', title: 'Any villain', entries: [wolves, shrine] },
      { id: 'g2', title: 'Golems', entries: [wolves] },
    ]
    expect(groupsMatching(groups, 'shrine')).toEqual([{ id: 'g1', title: 'Any villain', entries: [shrine] }])
  })
})
