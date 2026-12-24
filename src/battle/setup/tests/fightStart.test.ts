import { describe, expect, it } from 'vitest'
import { hasHeadStart, startsWithAmbush, turnNotesFor } from '../fightStart'
import { makeTestBattle } from '../../tests/testBattle'

const startingWith = (...start: string[]) => makeTestBattle([], { start })

describe('hasHeadStart and startsWithAmbush', () => {
  it('each counts alone', () => {
    expect(hasHeadStart(startingWith('headstart'))).toBe(true)
    expect(startsWithAmbush(startingWith('ambush'))).toBe(true)
    expect(hasHeadStart(startingWith())).toBe(false)
    expect(startsWithAmbush(startingWith())).toBe(false)
  })

  it('cancel each other out when both are there', () => {
    const both = startingWith('ambush', 'headstart')
    expect(hasHeadStart(both)).toBe(false)
    expect(startsWithAmbush(both)).toBe(false)
  })
})

describe('turnNotesFor', () => {
  it('gives the first enemy turn the slow and shield notes', () => {
    expect(turnNotesFor(startingWith('slow', 'shield'), true)).toEqual({ slow: true, shielded: true })
    expect(turnNotesFor(startingWith('slow'), true)).toEqual({ slow: true, shielded: false })
  })

  it('gives later enemy turns neither', () => {
    expect(turnNotesFor(startingWith('slow', 'shield'), false)).toEqual({ slow: false, shielded: false })
  })
})
