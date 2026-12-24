/**
 * The words on one item row in the Barracks loadout page: where the item is
 * now, and what its button says.
 */
import type { LoadoutItem } from '../../gear/loadout'

/** Like "Wearing it · 1 spare · worn by Bo". */
export function whereItemIs(item: LoadoutItem): string {
  const parts: string[] = []
  if (item.wornIn) parts.push('Wearing it')
  parts.push(`${item.spare} spare`)
  if (item.wornByOthers.length > 0) parts.push(`worn by ${item.wornByOthers.join(', ')}`)
  return parts.join(' · ')
}

/** The label of the Equip button for an item they aren't wearing: "Equip", or why it can't be put on. */
export function equipButtonLabel(item: LoadoutItem): 'Equip' | 'Stats too low' | 'None spare' {
  if (!item.canUse) return 'Stats too low'
  if (item.spare === 0) return 'None spare'
  return 'Equip'
}
