import { describe, expect, it } from 'vitest'
import { findAdventurer, newAdventurer, replaceAdventurer, saveAdventurer, withoutAdventurer } from '../adventurers'
import { DEFAULT_HERO_LOOK, type HeroLook } from '../heroLook'
import { firstAdventurer, gameWithAdventurer } from './testGame'
import { makeTestAdventurer } from './testAdventurer'

const bo = makeTestAdventurer({ id: 'a1', name: 'Bo' })
const pip = makeTestAdventurer({ id: 'a2', name: 'Pip' })
const roster = [bo, pip]

describe('findAdventurer', () => {
  it('finds the adventurer with the id', () => {
    expect(findAdventurer(roster, 'a2')).toBe(pip)
  })

  it('is undefined when nobody has the id', () => {
    expect(findAdventurer(roster, 'a9')).toBeUndefined()
  })
})

describe('withoutAdventurer', () => {
  it('leaves out the adventurer with the id and keeps the rest in order', () => {
    expect(withoutAdventurer(roster, 'a1')).toEqual([pip])
  })

  it('gives back an equal list when nobody has the id, without changing the old one', () => {
    const after = withoutAdventurer(roster, 'a9')
    expect(after).toEqual(roster)
    expect(after).not.toBe(roster)
  })
})

describe('replaceAdventurer', () => {
  it('swaps in the changed copy at the same place in the list', () => {
    const levelled = { ...bo, level: 2 }
    expect(replaceAdventurer(roster, levelled)).toEqual([levelled, pip])
  })

  it('leaves the old list as it was', () => {
    replaceAdventurer(roster, { ...bo, level: 2 })
    expect(roster[0].level).toBe(1)
  })
})

describe('newAdventurer', () => {
  const stats = { strength: 3, intelligence: 2, agility: 4, wisdom: 1, faith: 2, toughness: 5 }
  const look: HeroLook = { gender: 'female', skin: 'brown', hair: 'bob', hairColor: 'pink' }
  const fresh = newAdventurer('a7', 'Wren', stats, look)

  it('is level 1 with the given id, name and stats', () => {
    expect(fresh).toMatchObject({ id: 'a7', name: 'Wren', level: 1, stats })
  })

  it('starts with nothing yet: no experience, points, gear, deity or spells', () => {
    expect(fresh).toMatchObject({ experience: 0, skillPoints: 0, attributePoints: 0, deity: null, blessingsBought: 0, spells: [] })
    expect(fresh.gear).toEqual({ weapon: null, armor: null, amulet: null })
  })

  it('has the look it was given', () => {
    expect(fresh.look).toEqual(look)
    expect(newAdventurer('a8', 'Bo', stats, DEFAULT_HERO_LOOK).look).toEqual(DEFAULT_HERO_LOOK)
  })

  it('keeps the stats it starts with as the starting stats, for a respec to go back to', () => {
    expect(fresh.startingStats).toEqual(stats)
  })
})

describe('saveAdventurer', () => {
  const game = gameWithAdventurer({ name: 'Bo' })

  it('puts the changed copy on the roster in place of the old one', () => {
    const levelled = { ...firstAdventurer(game), level: 3 }
    expect(firstAdventurer(saveAdventurer(game, levelled))).toBe(levelled)
  })

  it('keeps everything else in the game as it was, and leaves the old game alone', () => {
    const after = saveAdventurer(game, { ...firstAdventurer(game), level: 3 })
    expect({ ...after, adventurers: game.adventurers }).toEqual(game)
    expect(firstAdventurer(game).level).toBe(1)
  })
})
