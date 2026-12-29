/**
 * useKnockedOutWalls: the beach wall tiles whose wall cannon has been knocked
 * out so far in this battle (see wallCannonTiles.ts), so the board can draw a
 * broken cannon there. A "ref" (useRef) is a box React keeps between draws
 * without redrawing when it changes: here it holds every wall cannon tile seen.
 */
import { useRef } from 'react'
import type { Tile } from '../../../battle/grid'
import type { NavalBattle } from '../../../naval/navalBattle'
import { knockedOutWallTiles, withWallTilesSeen } from './wallCannonTiles'

export const useKnockedOutWalls = (battle: NavalBattle): Tile[] => {
  const seen = useRef<Tile[]>([])
  seen.current = withWallTilesSeen(seen.current, battle)
  return knockedOutWallTiles(seen.current, battle)
}
