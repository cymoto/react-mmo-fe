import { describe, expect, it } from 'vitest'
import { findAdventurer, replaceAdventurer, withoutAdventurer } from '../adventurers'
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
