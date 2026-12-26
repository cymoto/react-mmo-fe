import { describe, expect, it } from 'vitest'
import { gameWithPort, portShip } from '../../../port/tests/testPort'
import { captainText, cannonsPerTurnText, crewLimits } from '../shipText'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'

describe('ship words on the Port panel', () => {
  it('says how many cannons the crew can fire a turn: one sailor steers, each cannon takes one more', () => {
    expect(cannonsPerTurnText('escort', 0)).toBe('Needs a sailor to sail')
    expect(cannonsPerTurnText('escort', 1)).toBe('Can fire 0 of 4 cannons a turn')
    expect(cannonsPerTurnText('escort', 3)).toBe('Can fire 2 of 4 cannons a turn')
    expect(cannonsPerTurnText('escort', 6)).toBe('Can fire 4 of 4 cannons a turn')
    expect(cannonsPerTurnText('transport', 2)).toBe('No cannons')
  })

  it('lets a ship take on men up to its kind’s room, from those waiting in port', () => {
    const ship = portShip('s1', 'escort', 2, 1)
    expect(crewLimits(ship, gameWithPort({ sailors: 1, riflemen: 10 }).port)).toEqual({ crew: 3, riflemen: 4 })
    expect(crewLimits(ship, gameWithPort({ sailors: 50, riflemen: 0 }).port)).toEqual({ crew: 6, riflemen: 1 })
  })
})

describe('captainText', () => {
  it('names the ship’s captain, or says it has none', () => {
    const game = { ...gameWithPort(), adventurers: [makeTestAdventurer({ id: 'a2', name: 'Vela' })] }
    expect(captainText(game, portShip('s1', 'escort', 1, 0, 'a2'))).toBe('Captain Vela')
    expect(captainText(game, portShip('s1'))).toBe('no captain')
  })
})
