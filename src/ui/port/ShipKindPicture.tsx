/**
 * A ship kind's picture as the port screens show it: sailing right, out of port
 * (the same pictures the sea battle uses, see ui/naval/board/navalArt.ts). If the file
 * can't load, a plain box stands in for it.
 */
import type { ShipKind } from '../../config/port'
import { NavalArt } from '../naval/board/NavalArt'
import { shipKindArt } from '../naval/board/navalArt'

export function ShipKindPicture({ kind }: { kind: ShipKind }) {
  return <NavalArt src={shipKindArt(kind, 'right')} className="port-ship-art" fallback="naval-ship-box" />
}
