/**
 * The action popup at sea: the land battle's black box with a rounded white border
 * (src/ui/battle/panels/ActionPopup.tsx, same look from actionPopup.css), beside your picked
 * ship, with Port cannons, Starboard cannons, Rifles, Board and Wait (see shipMenu.ts).
 * A line that can't be used now is greyed out, with the reason in small print under it.
 *
 * The arrow keys (or WASD) move the highlight and Enter picks, or the mouse can hover and
 * click; both move the same highlight (useNavalControls.ts). It's drawn in the layer over the
 * sea, placed by percent beside the ship's tile like the land popup (popupPlacement in
 * menuPlacement.ts), and moves to the ship's other side when the target being picked would be
 * under it. While a target is being picked it only shows the picked order: clicks go through it.
 */
import { useRef, type CSSProperties } from 'react'
import { popupPlacement } from '../../battle/controls/menuPlacement'
import { useMenuSpan } from '../../battle/controls/useMenuSpan'
import type { ShipMenuLine } from '../shipMenu'
import type { NavalMenu } from '../navalControlsView'

interface NavalActionPopupProps {
  menu: NavalMenu
  /** The sea's size in tiles, to place the popup by percent. */
  cols: number
  rows: number
  onHover: (index: number) => void
  onPick: (index: number) => void
}

export const NavalActionPopup = ({ menu, cols, rows, onHover, onPick }: NavalActionPopupProps) => {
  // A ref is a box React fills with the drawn element, so useMenuSpan can measure how many tiles it covers.
  const menuRef = useRef<HTMLDivElement>(null)
  const span = useMenuSpan(menuRef, cols, rows)
  const placement = popupPlacement(menu.ship.tile, cols, rows, menu.keepClear, span)
  const passive = menu.passive ? ' action-popup-passive' : ''
  return (
    <div
      ref={menuRef}
      className={`action-popup action-popup-${placement.side} naval-popup${passive}`}
      style={placement.style as CSSProperties}
      role="menu"
      aria-label={`${menu.ship.name}'s orders`}
      data-testid="naval-action-popup"
    >
      <div className="action-popup-column">
        {menu.lines.map((line, index) => (
          <PopupLine key={line.id} line={line} highlighted={index === menu.line} onHover={() => onHover(index)} onPick={() => onPick(index)} />
        ))}
      </div>
    </div>
  )
}

/** One line: its name, and the reason in small print when it's greyed out. */
const PopupLine = ({ line, highlighted, onHover, onPick }: { line: ShipMenuLine; highlighted: boolean; onHover: () => void; onPick: () => void }) => {
  return (
    <button
      type="button"
      role="menuitem"
      // Names for the smoke tests (see smoke/README.md): "ship-order-board" and the others, and "ship-done" for Wait.
      data-testid={line.id === 'wait' ? 'ship-done' : `ship-order-${line.id}`}
      data-highlighted={highlighted}
      className={highlighted ? 'action-popup-line action-popup-line-on' : 'action-popup-line'}
      disabled={!line.enabled}
      // tabIndex -1 keeps Tab for switching ships (see useNavalKeys.ts), not for stepping through these buttons.
      tabIndex={-1}
      onPointerEnter={onHover}
      onClick={onPick}
    >
      {line.label}
      {line.reason && <span className="naval-popup-reason">{line.reason}</span>}
    </button>
  )
}
