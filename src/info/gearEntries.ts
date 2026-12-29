/**
 * Encyclopedia entries for the armory's weapons and armor.
 */
import { describeBonus, gearInfo, type GearId } from '../gear/gear'
import { describeStatNeeds } from '../heroes/stats'
import { capitalize, priceFact, type InfoEntry } from './infoEntry'

/** A weapon or armor: what it does, what it needs, and its price. */
export const gearEntry = (id: GearId): InfoEntry => {
  const info = gearInfo(id)
  return {
    id,
    name: info.name,
    facts: [
      capitalize(describeBonus(id)),
      `Needs ${describeStatNeeds(info.needs) || 'nothing'}`,
      priceFact(info.price),
    ],
  }
}
