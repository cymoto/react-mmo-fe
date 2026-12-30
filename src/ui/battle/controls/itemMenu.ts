/**
 * The action popup's Item ▸ line and its submenu (see actionPopup.ts): what the picked
 * unit carries, as plain data. Each line is one item used on one person, ready to use
 * the moment it's picked (there's no target to pick on the board, since a potion only
 * reaches the unit itself or someone right next to them):
 *
 *   Potion ×2 → yourself
 *   Potion ×2 → Bran
 *
 * An item with nobody in reach it would help gets one greyed-out line, with why ("Nobody hurt in
 * reach" for a potion, "Nobody low on Divinity in reach" for holy water: a hero with no faith
 * has no Divinity to fill, and one with no magic no MP). Using an item doesn't
 * end the unit's go (see src/items/battleItems.ts), so the popup stays up after it.
 */
import type { Battle } from '../../../battle/battleState'
import type { BattleUnit } from '../../../battle/units'
import { itemTargets, noTargetReason } from '../../../items/battleItems'
import { bagLines, itemName, type BagLine } from '../../../items/items'
import type { MenuItem } from './actionPopup'

/** The Item line of the main menu: it opens the items submenu, and is greyed out when the unit carries nothing. */
export const itemMenuLine = (unit: BattleUnit): MenuItem => {
  const carriesAny = bagLines(unit.items).length > 0
  return { id: 'item', label: 'Item ▸', enabled: carriesAny, note: carriesAny ? undefined : 'Carries no items', choice: { kind: 'open', submenu: 'item' } }
}

/** The items submenu: for each item carried, one line per person it can go on now (or one greyed-out line for nobody). */
export const itemSubItems = (battle: Battle, unit: BattleUnit): MenuItem[] => {
  return bagLines(unit.items).flatMap((line) => linesForItem(battle, unit, line))
}

/** One item's lines: "Potion ×2 → Bran" for everyone in reach, or a greyed-out "Potion ×2" when nobody in reach would be helped. */
const linesForItem = (battle: Battle, unit: BattleUnit, line: BagLine): MenuItem[] => {
  const name = `${itemName(line.item)} ×${line.count}`
  const targets = itemTargets(battle, unit, line.item)
  // A greyed-out line is never picked, so its choice is only a stand-in.
  if (targets.length === 0) return [{ id: line.item, label: name, enabled: false, note: noTargetReason(line.item), choice: { kind: 'wait' } }]
  return targets.map((target) => ({
    id: `${line.item}:${target.id}`,
    label: `${name} → ${target.id === unit.id ? 'yourself' : target.name}`,
    enabled: true,
    choice: { kind: 'item', item: line.item, target: target.id },
  }))
}
