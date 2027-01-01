import { describe, expect, it } from 'vitest'
import { tileBox } from '../tileBox'

describe('tileBox', () => {
  it('places one tile by percent of the board: its corner and its size', () => {
    expect(tileBox({ x: 2, y: 1 }, 4, 2)).toEqual({ left: '50%', top: '50%', width: '25%', height: '50%' })
  })

  it('takes a spot between tiles too (a ship partway along its glide)', () => {
    expect(tileBox({ x: 0.5, y: 0 }, 10, 5)).toEqual({ left: '5%', top: '0%', width: '10%', height: '20%' })
  })
})
