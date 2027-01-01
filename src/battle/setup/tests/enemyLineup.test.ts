import { describe, expect, it } from 'vitest'
import { enemyLineup } from '../enemyLineup'

/** One row of the table below. */
interface LineupCase {
  name: string
  tags: string[]
  party: number
  changes: Record<string, number>
  expected: string[]
}

describe('enemyLineup', () => {
  // Each row: the villain's tags, how many adventurers, the quest events' changes, and the minions that come.
  const cases: LineupCase[] = [
    { name: 'brings one more minion than there are adventurers, from the villain’s tags (undead)', tags: ['undead'], party: 2, changes: {}, expected: ['skeleton', 'skeleton_archer', 'skeleton'] },
    { name: 'brings one more minion than there are adventurers, from the villain’s tags (troll)', tags: ['troll'], party: 1, changes: {}, expected: ['club_troll', 'rock_troll'] },
    { name: 'uses the villain’s most specific tag, so each villain brings their own enemy classes', tags: ['undead', 'sea'], party: 1, changes: {}, expected: ['skeleton', 'skeleton_rifleman'] },
    { name: 'falls back to a less specific tag when the last one has no list', tags: ['undead', 'no-list'], party: 1, changes: {}, expected: ['skeleton', 'skeleton_archer'] },
    { name: 'adds and takes away minions as quest events said', tags: ['undead'], party: 2, changes: { bone_hound: 2, skeleton: -1 }, expected: ['skeleton_archer', 'skeleton', 'bone_hound', 'bone_hound'] },
    { name: 'ignores enemy kinds it doesn’t know, and never goes below none', tags: ['undead'], party: 1, changes: { dragon: 3, skeleton: -5 }, expected: [] },
    { name: 'takes other minions (from the back) when there are none of the kind to take away', tags: ['troll'], party: 2, changes: { skeleton: -1 }, expected: ['club_troll', 'rock_troll'] },
    { name: 'takes other minions when there aren’t enough of the kind, so fewer always means fewer', tags: ['undead'], party: 2, changes: { skeleton_archer: -2 }, expected: ['skeleton'] },
    { name: 'adds new minions before taking any away, so a spawn and a remove of different kinds both count', tags: ['troll'], party: 1, changes: { skeleton: -1, bone_hound: 1 }, expected: ['club_troll', 'rock_troll'] },
  ]
  it.each(cases)('$name', ({ tags, party, changes, expected }) => {
    expect(enemyLineup(tags, party, changes)).toEqual(expected)
  })
})
