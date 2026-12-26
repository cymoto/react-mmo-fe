import type { ReactNode } from 'react'
import { describeBonus, gearInfo, type GearId } from '../../gear/gear'
import { describeStatNeeds } from '../../heroes/stats'
import { GearPicture } from './GearPicture'

/**
 * An item's picture, name, slot, bonus and needs. Shared by the Armory and
 * the Barracks gear picker. `children` adds extra lines (like the price or counts).
 * A tiered item's picture is tinted in its tier's color (GearPicture).
 */
export function GearItemDetails({ id, children }: { id: GearId; children?: ReactNode }) {
  const info = gearInfo(id)
  return (
    <div className="item-details">
      <GearPicture id={id} className="gear-art item-art" />
      <div>
        <h3>{info.name}</h3>
        <p className="shop-detail">
          {info.slot === 'weapon' ? 'Weapon' : 'Armor'} · {describeBonus(id)}
        </p>
        <p className="shop-detail">Needs: {describeNeeds(id)}</p>
        {children}
      </div>
    </div>
  )
}

/** "Strength 3, Toughness 4", or "nothing" for items anyone can use. */
function describeNeeds(id: GearId): string {
  return describeStatNeeds(gearInfo(id).needs) || 'nothing'
}
