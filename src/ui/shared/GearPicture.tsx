/**
 * An item's still picture (from public/art/gear/), tinted in its tier's color
 * when it's above Copper (see src/ui/art/tint.ts for how the tint works).
 * Copper items are a plain <img>, exactly as they always were.
 */
import type { GearId } from '../../gear/gear'
import { tintOf } from '../../gear/gearTiers'
import { gearArt } from '../art/art'
import { TINT_FILTER, tintMaskStyle } from '../art/tint'
import { classNames } from './classNames'

export function GearPicture({ id, className = 'gear-art' }: { id: GearId; className?: string }) {
  const tint = tintOf(id)
  const url = gearArt(id)
  if (!tint) return <img className={className} src={url} alt="" />
  return (
    <span className={classNames(className, 'tinted-picture')}>
      <img className="tinted-picture-image" src={url} alt="" style={{ filter: TINT_FILTER }} />
      <span className="tinted-picture-color" style={tintMaskStyle(url, tint)} />
    </span>
  )
}
