/**
 * Words for the Expeditions board and for an expedition under way: how big a haul
 * is ("120 arrows", or coins for copper) and how risky a trip is ("Medium risk").
 */
import { formatMoney } from '../../economy/money'
import { RESOURCE_LABELS, type ResourceKind } from '../../map/resources'
import { capitalize } from '../shared/text/capitalize'

/** A haul in words: copper as coins ("2 bronze 50 copper"), anything else as "120 arrows". Only whole amounts are shown. */
export const haulWords = (resource: ResourceKind, amount: number): string => {
  const whole = Math.floor(amount)
  if (resource === 'copper') return formatMoney(whole)
  return `${whole} ${RESOURCE_LABELS[resource].toLowerCase()}`
}

/** A trip's risk in words, like "Medium risk" (the rules may spell it "medium" or "Medium"). */
export const riskWords = (risk: string): string => {
  return `${capitalize(risk.toLowerCase())} risk`
}
