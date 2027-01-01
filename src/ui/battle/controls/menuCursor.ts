/**
 * The action popup's cursor (see actionPopup.ts for its lines, useActionPopup.ts for the hook that
 * keeps it): where it starts, where the arrow keys (or WASD) move it, and what Enter does on the
 * line it's on. Up and down move, wrapping round the ends; right opens a line's submenu, left
 * closes it; greyed-out lines are skipped. Plain functions, so they're tested without drawing.
 */
import type { Direction } from '../../shared/keyboard/keys'
import type { MenuItem, PopupChoice, Submenu, SubItemsFor } from './actionPopup'
import type { ItemPreview, Move } from './battleModes'

/**
 * Where the cursor is: `main` is the line of the main menu, `open` the submenu that's
 * open (null for none), and `sub` the line inside that submenu.
 */
export interface MenuCursor {
  main: number
  open: Submenu | null
  sub: number
}

/** Where the cursor starts: the first item that can be used (Wait, at worst), with no submenu open. */
export const startCursor = (items: MenuItem[]): MenuCursor => {
  return { main: firstEnabled(items), open: null, sub: 0 }
}

/** The index of the first usable item, or 0 when none can be used. */
const firstEnabled = (items: MenuItem[]): number => {
  return Math.max(0, items.findIndex((item) => item.enabled))
}

/**
 * The next usable item going one way (`step` is +1 for down, -1 for up), wrapping round
 * the ends. Stays put when no other item can be used.
 */
const nextEnabled = (items: MenuItem[], from: number, step: number): number => {
  for (let tries = 1; tries <= items.length; tries++) {
    // The extra "+ items.length" keeps the remainder positive when going up past the top.
    const index = (from + step * tries + items.length * tries) % items.length
    if (items[index].enabled) return index
  }
  return from
}

/** Where the cursor goes after an arrow key (or WASD). */
export const cursorAfterDirection = (cursor: MenuCursor, main: MenuItem[], subFor: SubItemsFor, direction: Direction): MenuCursor => {
  const step = direction === 'down' ? 1 : direction === 'up' ? -1 : 0
  if (cursor.open) {
    if (direction === 'left') return { ...cursor, open: null }
    return step ? { ...cursor, sub: nextEnabled(subFor(cursor.open), cursor.sub, step) } : cursor
  }
  if (step) return { ...cursor, main: nextEnabled(main, cursor.main, step) }
  // Right opens the highlighted line's submenu, if it has one and it isn't greyed out.
  const choice = choiceAt(cursor, main, subFor)
  return direction === 'right' && choice.kind === 'open' ? openedOn(cursor, choice.submenu, subFor) : cursor
}

/** The cursor with a submenu opened, on its first usable line. */
export const openedOn = (cursor: MenuCursor, submenu: Submenu, subFor: SubItemsFor): MenuCursor => {
  return { ...cursor, open: submenu, sub: firstEnabled(subFor(submenu)) }
}

/** The line the cursor is on: in the open submenu if there is one, else in the main menu (undefined if it's gone). */
const lineUnder = (cursor: MenuCursor, main: MenuItem[], subFor: SubItemsFor): MenuItem | undefined => {
  return cursor.open ? subFor(cursor.open)[cursor.sub] : main[cursor.main]
}

/** What Enter does on the line the cursor is on (nothing on a greyed-out one). */
export const choiceAt = (cursor: MenuCursor, main: MenuItem[], subFor: SubItemsFor): PopupChoice => {
  const item = lineUnder(cursor, main, subFor)
  return item?.enabled ? item.choice : { kind: 'none' }
}

/** The item line the cursor is on, like "Potion → Bran" (its range is tinted on the board), or null on any other line. */
export const highlightedItem = (cursor: MenuCursor, main: MenuItem[], subFor: SubItemsFor): ItemPreview | null => {
  const item = lineUnder(cursor, main, subFor)
  return item?.choice.kind === 'item' ? { item: item.choice.item, target: item.choice.target } : null
}

/** The move the cursor is on (its range is tinted on the board), or null on Wait, an item or a line that opens a submenu. */
export const highlightedMove = (cursor: MenuCursor, main: MenuItem[], subFor: SubItemsFor): Move | null => {
  const item = lineUnder(cursor, main, subFor)
  return item?.choice.kind === 'move' ? item.choice.move : null
}
