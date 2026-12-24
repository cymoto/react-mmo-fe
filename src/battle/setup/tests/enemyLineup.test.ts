import { describe, expect, it } from 'vitest'
import { enemyLineup } from '../enemyLineup'

describe('enemyLineup', () => {
  it('brings one more minion than there are adventurers, from the villain’s tags', () => {
    expect(enemyLineup(['undead'], 2, {})).toEqual(['skeleton', 'skeleton_archer', 'skeleton'])
    expect(enemyLineup(['troll'], 1, {})).toEqual(['club_troll', 'rock_troll'])
  })

  it('uses the villain’s most specific tag, so each villain brings their own enemy classes', () => {
    expect(enemyLineup(['undead', 'sea'], 1, {})).toEqual(['skeleton', 'skeleton_rifleman'])
    expect(enemyLineup(['undead', 'no-list'], 1, {})).toEqual(['skeleton', 'skeleton_archer'])
  })

  it('adds and takes away minions as quest events said', () => {
    expect(enemyLineup(['undead'], 2, { bone_hound: 2, skeleton: -1 })).toEqual(['skeleton_archer', 'skeleton', 'bone_hound', 'bone_hound'])
  })

  it('ignores enemy kinds it doesn’t know, and never goes below none', () => {
    expect(enemyLineup(['undead'], 1, { dragon: 3, skeleton: -5 })).toEqual([])
  })

  it('takes other minions (from the back) when there aren’t enough of the kind to take away, so fewer always means fewer', () => {
    expect(enemyLineup(['troll'], 2, { skeleton: -1 })).toEqual(['club_troll', 'rock_troll'])
    expect(enemyLineup(['undead'], 2, { skeleton_archer: -2 })).toEqual(['skeleton'])
  })

  it('adds new minions before taking any away, so a spawn and a remove of different kinds both count', () => {
    expect(enemyLineup(['troll'], 1, { skeleton: -1, bone_hound: 1 })).toEqual(['club_troll', 'rock_troll'])
  })
})
