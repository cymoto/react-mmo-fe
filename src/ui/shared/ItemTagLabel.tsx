/**
 * The small "Defensive" / "Offensive" label beside an item's name (the Bazaar and the
 * Barracks items picker). It's green for a defensive item and red for an offensive one,
 * the same colours its range shows in on the battle board (styled by .item-tag in
 * shared/cards.css). The tag itself is set per item in src/config/items.ts.
 */
import { itemTag, itemTagLabel, type ItemId } from '../../items/items'

export const ItemTagLabel = ({ item }: { item: ItemId }) => {
  const tag = itemTag(item)
  const helpText = tag === 'defensive' ? 'Used to help your own side' : 'Used to hurt the other side'
  return (
    <span className={`item-tag item-tag-${tag}`} title={helpText}>
      {itemTagLabel(item)}
    </span>
  )
}
