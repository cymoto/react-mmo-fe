/**
 * Encyclopedia entries for the armory's weapons and armor.
 */
import { describeBonus, gearInfo, type GearId } from '../gear/gear'
import { describeStatNeeds } from '../heroes/stats'
import { capitalize, priceFact, type InfoEntry } from './infoEntry'

/** A weapon or armor: what it does, what it needs, and its price. */
export function gearEntry(id: GearId): InfoEntry {
  const info = gearInfo(id)
  return {
    id,
    name: info.name,
    facts: [
      capitalize(describeBonus(id)),
      ...(info.slot === 'secondary' ? ['Carried in the secondary slot only, to switch to in battle'] : []),
      `Needs ${describeStatNeeds(info.needs) || 'nothing'}`,
      priceFact(info.price),
    ],
  }
}
