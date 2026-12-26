/**
 * useActionPopup: the action popup's cursor (part of useBattleControls.ts). The
 * menu itself (what's on it, what's greyed out, where the cursor goes) is worked
 * out by the plain functions in actionPopup.ts; this hook only remembers where the
 * cursor is and does what the player picks.
 *
 * The keyboard (arrows or WASD, Enter) and the mouse (hover, click) both move the
 * same cursor, so the highlighted line is always the one the player last touched.
 * Whatever move the cursor is on has its range tinted on the board (previewMove).
 */
import { useState } from 'react'
import type { Battle } from '../../../battle/battleState'
import type { SpellSchool } from '../../../battle/magic/spells'
import type { BattleUnit } from '../../../battle/units'
import type { Direction } from '../keyboard/keys'
import {
  choiceAt,
  cursorAfterDirection,
  highlightedMove,
  mainItems,
  openedOn,
  startCursor,
  subItems,
  type MenuCursor,
  type MenuItem,
  type PopupChoice,
} from './actionPopup'
import type { Move } from './battleModes'

/** What the popup draws, and what the keys and the mouse call. */
export interface ActionPopupControls {
  /** The main menu: Attack (or Shoot), Spell, Miracle, Wait. */
  items: MenuItem[]
  /** The lines of the open submenu (empty when none is open). */
  openItems: MenuItem[]
  cursor: MenuCursor
  /** An arrow key (or WASD): moves the cursor, opens or closes a submenu. */
  moveCursor: (direction: Direction) => void
  /** Enter: does what the highlighted line says. */
  confirm: () => void
  /** The mouse came onto a line of the main menu, or of the open submenu. */
  hoverMain: (index: number) => void
  hoverOpen: (index: number) => void
  /** A click on a line of the main menu (Spell and Miracle open or close their submenu), or of the open submenu. */
  clickMain: (index: number) => void
  clickOpen: (index: number) => void
  /** Escape: closes the open submenu. False when none was open (so Escape goes back a step instead). */
  closeSubmenu: () => boolean
}

/** What the popup's choices do: they're the battle controls' own pickMove, wait and previewMove. */
export interface PopupActions {
  pickMove: (move: Move) => void
  wait: () => void
  previewMove: (move: Move | null) => void
}

export function useActionPopup(battle: Battle, unit: BattleUnit | undefined, actions: PopupActions): ActionPopupControls {
  // The cursor, kept with the unit it belongs to and the turn: a different unit, or a new turn, starts afresh.
  const [held, setHeld] = useState<{ unit: string; turn: number; cursor: MenuCursor } | null>(null)
  const items = unit ? mainItems(battle, unit) : []
  const subFor = (school: SpellSchool) => (unit ? subItems(battle, unit, school) : [])
  const cursor = held && held.unit === unit?.id && held.turn === battle.turn ? held.cursor : startCursor(items)

  /** Moves the cursor, and tints the range of the move it's now on. */
  const moveTo = (next: MenuCursor) => {
    if (!unit) return
    setHeld({ unit: unit.id, turn: battle.turn, cursor: next })
    actions.previewMove(highlightedMove(next, items, subFor))
  }

  /** Does what a line says: picks a move (then a target), waits, or opens a submenu. */
  const carryOut = (at: MenuCursor, choice: PopupChoice) => {
    if (choice.kind === 'move') actions.pickMove(choice.move)
    else if (choice.kind === 'wait') actions.wait()
    else if (choice.kind === 'open') moveTo(openedOn(at, choice.school, subFor))
  }

  /** The cursor on line `index` of the main menu, closing any submenu. */
  const onMain = (index: number): MenuCursor => ({ main: index, open: null, sub: 0 })
  /** The cursor on line `index` of the open submenu. */
  const onOpen = (index: number): MenuCursor => ({ ...cursor, sub: index })

  return {
    items,
    openItems: cursor.open ? subFor(cursor.open) : [],
    cursor,
    moveCursor: (direction) => moveTo(cursorAfterDirection(cursor, items, subFor, direction)),
    confirm: () => carryOut(cursor, choiceAt(cursor, items, subFor)),
    // Hovering a greyed-out line doesn't move the cursor onto it (the keys never land there either).
    // Hovering another main line closes an open submenu; hovering the line it belongs to keeps it open.
    hoverMain: (index) => {
      if (!items[index]?.enabled || (cursor.open && index === cursor.main)) return
      moveTo(onMain(index))
    },
    hoverOpen: (index) => subFor(cursor.open!)[index]?.enabled && moveTo(onOpen(index)),
    clickMain: (index) => {
      const choice = choiceAt(onMain(index), items, subFor)
      // A second click on Spell (or Miracle) while its submenu is open closes it.
      if (choice.kind === 'open' && cursor.open === choice.school) moveTo(onMain(index))
      else carryOut(onMain(index), choice)
    },
    clickOpen: (index) => carryOut(onOpen(index), choiceAt(onOpen(index), items, subFor)),
    closeSubmenu: () => {
      if (!cursor.open) return false
      moveTo({ ...cursor, open: null })
      return true
    },
  }
}
