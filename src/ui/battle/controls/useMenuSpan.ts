/**
 * useMenuSpan: measures how many tiles the action popup covers (see menuSpanOf in menuPlacement.ts),
 * so it can tell when the tile being targeted is under it.
 *
 * `menuRef` is a React "ref": a box React fills with the popup's real page element once it's drawn,
 * so we can ask the browser how big it is. The board is the element the popup is placed inside
 * (its "offsetParent"), and one tile is the board's size divided by its columns and rows.
 *
 * useLayoutEffect runs straight after React changes the page but before the browser shows it, so a
 * new size (say a submenu opened and made the popup wider) is measured and used without a flicker.
 * It runs after every draw; setting the same span again is skipped, so it doesn't loop.
 */
import { useLayoutEffect, useState, type RefObject } from 'react'
import { menuSpanOf, type MenuSpan } from './menuPlacement'

export const useMenuSpan = (menuRef: RefObject<HTMLElement | null>, cols: number, rows: number): MenuSpan | undefined => {
  const [span, setSpan] = useState<MenuSpan | undefined>(undefined)
  useLayoutEffect(() => {
    const measured = measureSpan(menuRef.current, cols, rows)
    if (measured && !sameSpan(measured, span)) setSpan(measured)
  })
  return span
}

/** The popup's span in tiles, or undefined while it isn't on the page yet. */
const measureSpan = (menu: HTMLElement | null, cols: number, rows: number): MenuSpan | undefined => {
  const board = menu?.offsetParent
  if (!menu || !(board instanceof HTMLElement)) return undefined
  const tile = { width: board.clientWidth / cols, height: board.clientHeight / rows }
  return menuSpanOf({ width: menu.offsetWidth + gapBeside(menu), height: menu.offsetHeight }, tile)
}

/** The little gap between the unit and the popup (its CSS margin), which pushes it that much further over. */
const gapBeside = (menu: HTMLElement): number => {
  return parseFloat(getComputedStyle(menu).marginLeft) || 0
}

/** True when two spans are the same size (or both missing). */
const sameSpan = (a: MenuSpan | undefined, b: MenuSpan | undefined): boolean => {
  return a?.cols === b?.cols && a?.rows === b?.rows
}
