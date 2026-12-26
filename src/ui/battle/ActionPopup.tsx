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
 * popupPlacement in actionPopup.ts) and scrolls with a wide board. Its look is
 * `.action-popup` in actionPopup.css.
 */
import type { CSSProperties } from 'react'
import type { Battle } from '../../battle/battleState'
import type { BattleUnit } from '../../battle/units'
import { popupPlacement, type MenuItem } from './controls/actionPopup'
import type { ActionPopupControls } from './controls/useActionPopup'

export function ActionPopup({ unit, battle, popup }: { unit: BattleUnit; battle: Battle; popup: ActionPopupControls }) {
  const placement = popupPlacement(unit.tile, battle.map.cols, battle.map.rows)
  return (
    // The submenu opens on the side away from the unit, so the unit stays in view.
    <div className={`action-popup action-popup-${placement.side}`} style={placement.style as CSSProperties} role="menu" aria-label={`${unit.name}'s actions`} data-testid="action-popup">
      <MenuColumn items={popup.items} highlighted={popup.cursor.open ? null : popup.cursor.main} opened={openedIndex(popup)} onHover={popup.hoverMain} onClick={popup.clickMain} />
      {popup.cursor.open && <MenuColumn items={popup.openItems} highlighted={popup.cursor.sub} opened={null} onHover={popup.hoverOpen} onClick={popup.clickOpen} />}
    </div>
  )
}

/** The main menu line whose submenu is open (it stays lit while the cursor is in the submenu), or null. */
function openedIndex(popup: ActionPopupControls): number | null {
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
function MenuColumn({ items, highlighted, opened, onHover, onClick }: MenuColumnProps) {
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
function lineClass(isHighlighted: boolean, isOpened: boolean): string {
  if (isHighlighted) return 'action-popup-line action-popup-line-on'
  return isOpened ? 'action-popup-line action-popup-line-open' : 'action-popup-line'
}
