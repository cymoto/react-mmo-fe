import { describe, expect, it } from 'vitest'
import { shipViewOf } from '../shipView'
import { makeTestShip } from './testNaval'

// Which of its kind's pictures a ship shows on the sea board (n: "make ship art for ship facing up and down").
describe('the view of a ship the board shows', () => {
  it('is the stern view when it faces up (sailing up the screen, bow away from us)', () => {
    expect(shipViewOf(makeTestShip({ id: 'p1', facing: 'up', shownSide: 'left' }))).toEqual({ view: 'up', mirrored: false })
  })

  it('is the bow view when it faces down (sailing down the screen, bow toward us)', () => {
    expect(shipViewOf(makeTestShip({ id: 'e1', side: 'enemy', facing: 'down', shownSide: 'left' }))).toEqual({ view: 'down', mirrored: false })
  })

  it('is the side view, as drawn (bow right), when it faces right', () => {
    expect(shipViewOf(makeTestShip({ id: 'p1', facing: 'right' }))).toEqual({ view: 'side', mirrored: false })
  })

  it('is the side view mirrored when it faces left', () => {
    expect(shipViewOf(makeTestShip({ id: 'e1', side: 'enemy', facing: 'left' }))).toEqual({ view: 'side', mirrored: true })
  })

  it('goes by its facing, not the side it showed last, when it faces left or right', () => {
    expect(shipViewOf(makeTestShip({ id: 'p1', facing: 'left', shownSide: 'right' }))).toEqual({ view: 'side', mirrored: true })
  })
})
