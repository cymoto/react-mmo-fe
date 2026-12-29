/**
 * An item's still picture (from public/art/gear/). Each tier has a picture of its
 * own, so this is a plain <img> of the file gearArt() names (see src/ui/art/art.ts).
 */
import type { GearId } from '../../gear/gear'
import { gearArt } from '../art/art'

export const GearPicture = ({ id, className = 'gear-art' }: { id: GearId; className?: string }) => {
  return <img className={className} src={gearArt(id)} alt="" />
}
