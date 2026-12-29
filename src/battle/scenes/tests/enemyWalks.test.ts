import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../tests/testBattle'
import { playMarkNow, recordWalk, walksOf, WALKS_KEPT } from '../enemyWalks'

const path = [{ x: 3, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 0 }]

describe('recordWalk', () => {
  it('writes down the walk with the tiles, the facing it set off with and the scene it plays before', () => {
    const battle = makeTestBattle([], { nextSceneId: 4 })
    const after = recordWalk(battle, 'e1', path, 'left')
    expect(walksOf(after)).toEqual([{ id: 1, unitId: 'e1', path, startFacing: 'left', beforeScene: 4 }])
  })

  it('numbers each walk one more than the last', () => {
    const once = recordWalk(makeTestBattle([]), 'e1', path, 'left')
    const twice = recordWalk(once, 'e2', path, 'left')
    expect(walksOf(twice).map((walk) => walk.id)).toEqual([1, 2])
  })

  it('writes nothing for a unit that stays where it is', () => {
    const battle = makeTestBattle([])
    expect(recordWalk(battle, 'e1', [{ x: 3, y: 0 }], 'left')).toBe(battle)
  })

  it('keeps only the newest few walks', () => {
    let battle = makeTestBattle([])
    for (let walk = 0; walk < WALKS_KEPT + 3; walk++) battle = recordWalk(battle, 'e1', path, 'left')
    expect(walksOf(battle)).toHaveLength(WALKS_KEPT)
    // The newest keeps counting up from the ones dropped.
    expect(walksOf(battle).at(-1)!.id).toBe(WALKS_KEPT + 3)
  })

  it('reads a battle saved before walks were written down as having none', () => {
    expect(walksOf(makeTestBattle([]))).toEqual([])
  })
})

describe('playMarkNow', () => {
  it('notes the newest walk and the newest scene written down so far', () => {
    const walked = recordWalk(makeTestBattle([], { nextSceneId: 4 }), 'e1', path, 'left')
    expect(playMarkNow(walked)).toEqual({ walk: 1, scene: 3 })
  })

  it('is 0 and 0 before anything was written down', () => {
    expect(playMarkNow(makeTestBattle([], { nextSceneId: 1 }))).toEqual({ walk: 0, scene: 0 })
  })
})
