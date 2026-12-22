import type { ReactNode } from 'react'
import { describeBonus, gearInfo, type GearId } from '../gear/gear'
import { STAT_INFO, type StatName } from '../heroes/stats'
import { gearArt } from './art'

/**
 * An item's picture, name, slot, bonus and needs. Shared by the Armory and
 * Loadout screens. `children` adds extra lines (like the price or counts).
 */
export function GearItemDetails({ id, children }: { id: GearId; children?: ReactNode }) {
  const info = gearInfo(id)
  return (
    <div className="item-details">
      <img className="gear-art item-art" src={gearArt(id)} alt="" />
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
  const needs = Object.entries(gearInfo(id).needs) as [StatName, number][]
  if (needs.length === 0) return 'nothing'
  return needs.map(([stat, lowest]) => `${STAT_INFO[stat].label} ${lowest}`).join(', ')
}
