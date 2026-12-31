/**
 * useActionPopup: the action popup's cursor (part of useBattleControls.ts). The
 * menu itself (what's on it, what's greyed out, where the cursor goes) is worked
 * out by the plain functions in actionPopup.ts; this hook only remembers where the
 * cursor is and does what the player picks.
 *
 * The keyboard (arrows or WASD, Enter) and the mouse (hover, click) both move the
 * same cursor, so the highlighted line is always the one the player last touched.
 * Whatever move (or item) the cursor is on has its range tinted on the board (previewMove).
 */
import { useState } from 'react'
import type { Battle } from '../../../battle/battleState'
import type { BattleUnit } from '../../../battle/units'
import type { Direction } from '../../shared/keyboard/keys'
import {
  choiceAt,
  cursorAfterDirection,
  highlightedItem,
  highlightedMove,
  mainItems,
  openedOn,
  startCursor,
  subItems,
  type MenuCursor,
  type MenuItem,
  type PopupChoice,
  type Submenu,
} from './actionPopup'
import type { ItemId } from '../../../items/items'
import type { ItemPreview, Move } from './battleModes'
import type { FaeTalentId } from '../../../config/faeTalents'

/** What the popup draws, and what the keys and the mouse call. */
export interface ActionPopupControls {
  /** The main menu: Attack (or Shoot), Spell, Miracle, Item, Wait. */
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
  /** A click on a line of the main menu (Spell, Miracle and Item open or close their submenu), or of the open submenu. */
  clickMain: (index: number) => void
  clickOpen: (index: number) => void
  /** Escape: closes the open submenu. False when none was open (so Escape goes back a step instead). */
  closeSubmenu: () => boolean
}

/** What the popup's choices do: they're the battle controls' own pickMove, useItem, wait and previewMove. */
export interface PopupActions {
  pickMove: (move: Move) => void
  /** Uses one of the unit's items on someone (the unit's own id, or an ally's). Their go isn't over. */
  useItem: (item: ItemId, target: string) => void
  /** Vairess uses a Fae talent on herself (Sparkleshield, Fae trick). She can still walk afterwards. */
  useTalent: (talent: FaeTalentId) => void
  /** Penelope guards an ally next to her (by id). She can still walk afterwards. */
  bodyguard: (allyId: string) => void
  wait: () => void
  /** The cursor is now on a move's line (`move`), an item's line (`item`), or neither (both null). */
  previewMove: (move: Move | null, item: ItemPreview | null) => void
}

export const useActionPopup = (battle: Battle, unit: BattleUnit | undefined, actions: PopupActions): ActionPopupControls => {
  // The cursor, kept with the unit it belongs to and the turn: a different unit, or a new turn, starts afresh.
  const [held, setHeld] = useState<{ unit: string; turn: number; cursor: MenuCursor } | null>(null)
  const items = unit ? mainItems(battle, unit) : []
  const subFor = (submenu: Submenu) => (unit ? subItems(battle, unit, submenu) : [])
  const cursor = held && held.unit === unit?.id && held.turn === battle.turn ? held.cursor : startCursor(items)

  /** Moves the cursor, and tints the range of the move (or item) it's now on. */
  const moveTo = (next: MenuCursor) => {
    if (!unit) return
    setHeld({ unit: unit.id, turn: battle.turn, cursor: next })
    actions.previewMove(highlightedMove(next, items, subFor), highlightedItem(next, items, subFor))
  }

  /** Does what a line says: picks a move (then a target), uses an item, waits, or opens a submenu. */
  const carryOut = (at: MenuCursor, choice: PopupChoice) => {
    if (choice.kind === 'move') actions.pickMove(choice.move)
    else if (choice.kind === 'item') useAndStartOver(choice.item, choice.target)
    else if (choice.kind === 'talent') talentAndStartOver(choice.talent)
    else if (choice.kind === 'guard') guardAndStartOver(choice.ally)
    else if (choice.kind === 'wait') actions.wait()
    else if (choice.kind === 'open') moveTo(openedOn(at, choice.submenu, subFor))
  }

  /** Uses the item, then puts the cursor back at the start (the menu stays up: the unit can still act). */
  const useAndStartOver = (item: ItemId, target: string) => {
    actions.useItem(item, target)
    setHeld(null)
    // The item line is gone from under the cursor, so its range tint goes too.
    actions.previewMove(null, null)
  }

  /** Uses the talent on herself, then puts the cursor back at the start (the menu stays up while she can still walk). */
  const talentAndStartOver = (talent: FaeTalentId) => {
    actions.useTalent(talent)
    setHeld(null)
    actions.previewMove(null, null)
  }

  /** Guards the ally, then puts the cursor back at the start (the menu stays up while she can still walk). */
  const guardAndStartOver = (allyId: string) => {
    actions.bodyguard(allyId)
    setHeld(null)
    actions.previewMove(null, null)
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
      // A second click on Spell (or Miracle, or Item) while its submenu is open closes it.
      if (choice.kind === 'open' && cursor.open === choice.submenu) moveTo(onMain(index))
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
