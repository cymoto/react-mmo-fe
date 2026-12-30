import { describe, expect, it } from 'vitest'
import { createPortRaidBattle } from '../../../../naval/fleets/fleetBattles'
import { withoutShip } from '../../../../naval/navalBattle'
import { knockedOutWallTiles, wallCannonTiles, withWallTilesSeen } from '../wallCannonTiles'

const escort = { id: 's1', kind: 'escort' as const, crew: 6, riflemen: 4 }
const skiff = { id: 'pirate-1', kind: 'skiff' as const, crew: 3, riflemen: 6 }

describe('wall cannon tiles on the sea board', () => {
  const battle = createPortRaidBattle([escort], 3, [skiff], 7)

  it('lists the tiles the wall cannons stand on', () => {
    const tiles = wallCannonTiles(battle)
    expect(tiles).toHaveLength(3)
    expect(tiles.every((tile) => tile.x === 0)).toBe(true)
  })

  it('remembers every wall cannon tile seen, without repeats', () => {
    const seen = withWallTilesSeen(withWallTilesSeen([], battle), battle)
    expect(seen).toHaveLength(3)
  })

  it('finds the wall cannons knocked out since: seen once, gone now', () => {
    const seen = withWallTilesSeen([], battle)
    const firstWall = battle.ships.find((ship) => ship.kind === 'wall-cannon')!
    const later = withoutShip(battle, firstWall.id)
    expect(knockedOutWallTiles(seen, later)).toEqual([firstWall.tile])
    expect(knockedOutWallTiles(seen, battle)).toEqual([])
  })
})
