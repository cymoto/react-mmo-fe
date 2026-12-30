import { describe, expect, it } from 'vitest'
import { makeTestBattle, makeTestShip } from '../../../naval/tests/testNaval'
import { firstUsableLine, lineAfterStep, shipMenuLines, type ShipMenuLine } from '../shipMenu'

/** The line with this id. */
const line = (lines: ShipMenuLine[], id: string): ShipMenuLine => {
  return lines.find((each) => each.id === id)!
}

// p1 faces up, so its port (left) side looks at x 4 and less, its starboard (right) side at x 6 and more.
const ship = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, facing: 'up', riflemen: 4, crew: 8 })
const besidePort = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 4, y: 5 } })

describe('a wall cannon’s popup menu', () => {
  // A wall cannon on the beach wall faces up, so its one gun (its starboard side) fires right, out to sea.
  const wall = makeTestShip({ id: 'w1', kind: 'wall-cannon', tile: { x: 0, y: 5 }, facing: 'up', riflemen: 0, crew: 0 })
  const outAtSea = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 3, y: 5 } })

  it('just says Shoot and Wait (n: "Port cannons" made no sense for a wall gun)', () => {
    const lines = shipMenuLines(makeTestBattle([wall, outAtSea]), wall)
    expect(lines.map((each) => [each.id, each.label])).toEqual([
      ['starboard', 'Shoot'],
      ['wait', 'Wait'],
    ])
  })

  it('lets Shoot fire at a ship in its row, and greys it out with the reason when there is none', () => {
    expect(line(shipMenuLines(makeTestBattle([wall, outAtSea]), wall), 'starboard').enabled).toBe(true)
    const elsewhere = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 3, y: 1 } })
    expect(line(shipMenuLines(makeTestBattle([wall, elsewhere]), wall), 'starboard')).toMatchObject({ enabled: false, reason: 'No enemy on that side in range' })
  })
})

describe('the ship’s popup menu', () => {
  it('offers port and starboard cannons, rifles, board and wait, in that order', () => {
    const lines = shipMenuLines(makeTestBattle([ship, besidePort]), ship)
    expect(lines.map((each) => each.id)).toEqual(['port', 'starboard', 'rifles', 'board', 'wait'])
  })

  it('lets the ship use what reaches an enemy, and greys out the rest with the reason', () => {
    const lines = shipMenuLines(makeTestBattle([ship, besidePort]), ship)
    expect(line(lines, 'port').enabled).toBe(true)
    expect(line(lines, 'rifles').enabled).toBe(true)
    expect(line(lines, 'board').enabled).toBe(true)
    expect(line(lines, 'starboard')).toMatchObject({ enabled: false, reason: 'No enemy on that side in range' })
    expect(line(lines, 'wait').enabled).toBe(true)
  })

  it('says the enemy is too far for rifles and boarding', () => {
    const far = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 2, y: 5 } })
    const lines = shipMenuLines(makeTestBattle([ship, far]), ship)
    expect(line(lines, 'port').enabled).toBe(true)
    expect(line(lines, 'rifles')).toMatchObject({ enabled: false, reason: 'Not alongside an enemy ship' })
    expect(line(lines, 'board')).toMatchObject({ enabled: false, reason: 'Not alongside an enemy ship' })
  })

  it('says a diagonal enemy is not alongside for rifles', () => {
    const diagonal = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 4, y: 4 } })
    expect(line(shipMenuLines(makeTestBattle([ship, diagonal]), ship), 'rifles')).toMatchObject({ enabled: false, reason: 'Not alongside an enemy ship' })
  })

  it('says when a side has fired, or there’s no crew free to work the guns', () => {
    const fired = { ...ship, firedPort: true }
    expect(line(shipMenuLines(makeTestBattle([fired, besidePort]), fired), 'port').reason).toBe('Fired this turn')
    const shortHanded = { ...ship, crew: 1 }
    expect(line(shipMenuLines(makeTestBattle([shortHanded, besidePort]), shortHanded), 'port').reason).toBe('No crew free to work the guns')
  })

  it('says when a ship has no cannons (a Transport)', () => {
    const transport = { ...ship, kind: 'transport' as const }
    expect(line(shipMenuLines(makeTestBattle([transport, besidePort]), transport), 'port').reason).toBe('No cannons on this ship')
  })

  it('says when there are no riflemen aboard, or they fired this turn', () => {
    const empty = { ...ship, riflemen: 0 }
    const emptyLines = shipMenuLines(makeTestBattle([empty, besidePort]), empty)
    expect(line(emptyLines, 'rifles').reason).toBe('No riflemen aboard')
    expect(line(emptyLines, 'board').reason).toBe('No riflemen aboard')
    const shot = { ...ship, riflesFired: true }
    expect(line(shipMenuLines(makeTestBattle([shot, besidePort]), shot), 'rifles').reason).toBe('Riflemen fired this turn')
  })
})

describe('the popup’s cursor', () => {
  const lines = shipMenuLines(makeTestBattle([ship]), ship)

  it('starts on the first line that can be used (Wait, when nothing else can)', () => {
    expect(lines[firstUsableLine(lines)].id).toBe('wait')
    const withEnemy = shipMenuLines(makeTestBattle([ship, besidePort]), ship)
    expect(withEnemy[firstUsableLine(withEnemy)].id).toBe('port')
  })

  it('steps over greyed-out lines and wraps round the ends', () => {
    const withEnemy = shipMenuLines(makeTestBattle([ship, besidePort]), ship)
    // port (0) -> rifles (2), skipping starboard; up from port wraps to wait (4).
    expect(lineAfterStep(withEnemy, 0, 1)).toBe(2)
    expect(lineAfterStep(withEnemy, 0, -1)).toBe(4)
    // With only Wait usable, it stays put.
    expect(lineAfterStep(lines, 4, 1)).toBe(4)
  })
})
