import { describe, expect, it } from 'vitest'
import type { Facing } from '../facing'
import { shipViewOf, type ShipViewPose } from '../shipView'
import type { ShownSide } from '../shownSide'
import { makeTestShip } from './testNaval'

// Which of its kind's pictures a ship shows on the sea board (n: "make ship art for ship facing up and down").
describe('the view of a ship the board shows', () => {
  it.each<[string, Facing, ShownSide | undefined, ShipViewPose]>([
    ['the stern view when it faces up (sailing up the screen, bow away from us)', 'up', 'left', { view: 'up', mirrored: false }],
    ['the bow view when it faces down (sailing down the screen, bow toward us)', 'down', 'left', { view: 'down', mirrored: false }],
    ['the side view, as drawn (bow right), when it faces right', 'right', undefined, { view: 'side', mirrored: false }],
    ['the side view mirrored when it faces left', 'left', undefined, { view: 'side', mirrored: true }],
    // It goes by its facing, not the side it showed last, when it faces left or right.
    ['the side view by its facing, not the side it showed last', 'left', 'right', { view: 'side', mirrored: true }],
  ])('is %s', (_name, facing, shownSide, pose) => {
    expect(shipViewOf(makeTestShip({ id: 'p1', facing, shownSide }))).toEqual(pose)
  })
})
