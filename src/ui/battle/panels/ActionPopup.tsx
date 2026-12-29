/**
 * The action popup: after an adventurer walks, a small black box with a rounded
 * white border pops up beside them on the board, with Attack (Shoot with a ranged
 * weapon), Spell ▸, Miracle ▸ and Wait. Spell and Miracle open a submenu of what
 * they know; they're greyed out when they know none. A greyed-out line can't be
 * picked (hovering it says why, when the supplies ran out).
 *
 * The arrow keys (or WASD) move the highlight and Enter picks, or the mouse can
 * hover and click. Both move the same cursor (useActionPopup.ts). The line the
 * cursor is on tints that move's range on the board.
 *
 * It's drawn inside the board, so it's placed by percent like the units (see
 * popupPlacement in menuPlacement.ts) and scrolls with a wide board. Its look is
 * `.action-popup` in actionPopup.css.
 *
 * It stays up while the player picks who the move is for, with the picked move lit, but then
 * it's only there to show what was picked: clicks go through it to the board (`passive`). When
 * the tile being targeted (`keepClear`) would be under it, it moves to the unit's other side.
 */
import { useRef, type CSSProperties } from 'react'
import type { Battle } from '../../../battle/battleState'
import type { Tile } from '../../../battle/grid'
import type { BattleUnit } from '../../../battle/units'
import type { MenuItem } from '../controls/actionPopup'
import { popupPlacement } from '../controls/menuPlacement'
import type { ActionPopupControls } from '../controls/useActionPopup'
import { useMenuSpan } from '../controls/useMenuSpan'

/** What the popup needs: whose it is, the battle, its cursor, the tile to keep clear, and whether it's only on show. */
interface ActionPopupProps {
  unit: BattleUnit
  battle: Battle
  popup: ActionPopupControls
  keepClear?: Tile
  passive: boolean
}

export const ActionPopup = ({ unit, battle, popup, keepClear, passive }: ActionPopupProps) => {
  const { cols, rows } = battle.map
  // A ref is a box React fills with the drawn element, so useMenuSpan can measure it.
  const menuRef = useRef<HTMLDivElement>(null)
  const span = useMenuSpan(menuRef, cols, rows)
  const placement = popupPlacement(unit.tile, cols, rows, keepClear, span)
  return (
    // The submenu opens on the side away from the unit, so the unit stays in view.
    <div
      ref={menuRef}
      className={popupClass(placement.side, passive)}
      style={placement.style as CSSProperties}
      role="menu"
      aria-label={`${unit.name}'s actions`}
      data-testid="action-popup"
    >
      <MenuColumn items={popup.items} highlighted={popup.cursor.open ? null : popup.cursor.main} opened={openedIndex(popup)} onHover={popup.hoverMain} onClick={popup.clickMain} />
      {popup.cursor.open && <MenuColumn items={popup.openItems} highlighted={popup.cursor.sub} opened={null} onHover={popup.hoverOpen} onClick={popup.clickOpen} />}
    </div>
  )
}

/** The popup's classes: which side of the unit it's on, and whether clicks go through it. */
const popupClass = (side: 'left' | 'right', passive: boolean): string => {
  const classes = `action-popup action-popup-${side}`
  return passive ? `${classes} action-popup-passive` : classes
}

/** The main menu line whose submenu is open (it stays lit while the cursor is in the submenu), or null. */
const openedIndex = (popup: ActionPopupControls): number | null => {
  return popup.cursor.open ? popup.cursor.main : null
}

/** What one column of lines needs: the lines, which one the cursor is on, and what the mouse does. */
interface MenuColumnProps {
  items: MenuItem[]
  highlighted: number | null
  opened: number | null
  onHover: (index: number) => void
  onClick: (index: number) => void
}

/** One column of lines: the main menu, or the open submenu. */
const MenuColumn = ({ items, highlighted, opened, onHover, onClick }: MenuColumnProps) => {
  return (
    <div className="action-popup-column">
      {items.map((item, index) => (
        <button
          key={item.id}
          type="button"
          role="menuitem"
          // For the smoke tests: the line's id (like "wait") and whether the cursor is on it.
          data-testid={`action-${item.id}`}
          data-highlighted={index === highlighted}
          className={lineClass(index === highlighted, index === opened)}
          title={item.note}
          disabled={!item.enabled}
          // tabIndex -1 keeps Tab for switching adventurers (see useBattleKeys.ts), not for stepping through these buttons.
          tabIndex={-1}
          onPointerEnter={() => onHover(index)}
          onClick={() => onClick(index)}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}

/** A line's classes: lit up while the cursor is on it, or while its submenu is open. */
const lineClass = (isHighlighted: boolean, isOpened: boolean): string => {
  if (isHighlighted) return 'action-popup-line action-popup-line-on'
  return isOpened ? 'action-popup-line action-popup-line-open' : 'action-popup-line'
}
