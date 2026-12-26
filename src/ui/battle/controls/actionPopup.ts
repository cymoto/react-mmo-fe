/**
 * The action popup's menu, as plain data and functions (ActionPopup.tsx draws it,
 * useActionPopup.ts keeps where the cursor is). After an adventurer walks, the
 * popup next to them offers:
 *
 *   Attack (or Shoot)   a normal attack; greyed out when nobody is in reach
 *   Spell  ▸            opens a submenu of their spells; greyed out when they know none
 *   Miracle ▸           the same for miracles
 *   Wait                ends their go without acting
 *
 * The arrow keys (or WASD) move a cursor through it: up and down move, right opens
 * a submenu, left closes it. Greyed-out items are skipped. Enter picks (choiceAt).
 */
import type { Battle } from '../../../battle/battleState'
import type { Tile } from '../../../battle/grid'
import { needsAim } from '../../../battle/minigames/aimAttempt'
import { SPELLS, type SpellSchool } from '../../../battle/magic/spells'
import type { BattleUnit } from '../../../battle/units'
import type { Direction } from '../keyboard/keys'
import { spellButtonLabel, supplyShortNote } from '../battleText'
import type { Move } from './battleModes'
import { hasAnyUse } from './battleTargets'

/** What picking an item does: use a move (then pick a target), open a submenu, wait, or nothing (greyed out). */
export type PopupChoice = { kind: 'move'; move: Move } | { kind: 'open'; school: SpellSchool } | { kind: 'wait' } | { kind: 'none' }

/** One line of the menu. */
export interface MenuItem {
  /** A name that stays the same between draws (React uses it as the key). */
  id: string
  label: string
  /** False draws it greyed out; the cursor skips it and picking it does nothing. */
  enabled: boolean
  /** Hover text, like "Needs 1 arrows" when the supplies have run out. */
  note?: string
  /** What picking it does (when enabled). */
  choice: Exclude<PopupChoice, { kind: 'none' }>
}

/**
 * Where the cursor is: `main` is the line of the main menu, `open` the submenu that's
 * open (null for none), and `sub` the line inside that submenu.
 */
export interface MenuCursor {
  main: number
  open: SpellSchool | null
  sub: number
}

/** The submenu's lines for spells or miracles (given by the caller, so it's worked out only when needed). */
export type SubItemsFor = (school: SpellSchool) => MenuItem[]

/** The main menu for this unit: Attack (Shoot with a ranged weapon), Spell, Miracle, Wait. */
export function mainItems(battle: Battle, unit: BattleUnit): MenuItem[] {
  return [
    {
      id: 'attack',
      label: attackLabel(unit),
      enabled: hasAnyUse(battle, unit, 'attack'),
      note: supplyShortNote(battle, unit, 'attack'),
      choice: { kind: 'move', move: 'attack' },
    },
    schoolItem(unit, 'spell', 'Spell'),
    schoolItem(unit, 'miracle', 'Miracle'),
    { id: 'wait', label: 'Wait', enabled: true, choice: { kind: 'wait' } },
  ]
}

/**
 * "Shoot" for a weapon that fires from range (a bow, musket, hand crossbow, mortar or
 * throwing knives: every attack that goes through the aiming game), "Attack" otherwise.
 */
export function attackLabel(unit: BattleUnit): string {
  return needsAim(unit) ? 'Shoot' : 'Attack'
}

/** The Spell or Miracle line: it opens the submenu, and is greyed out when the unit knows none of that school. */
function schoolItem(unit: BattleUnit, school: SpellSchool, label: string): MenuItem {
  return { id: school, label: `${label} ▸`, enabled: spellsOf(unit, school).length > 0, choice: { kind: 'open', school } }
}

/** The unit's spells of one school (spells or miracles), in the order they learned them. */
function spellsOf(unit: BattleUnit, school: SpellSchool) {
  return unit.spells.filter((spell) => SPELLS[spell].school === school)
}

/** The submenu: one line per spell (or miracle) of that school, greyed out when nobody is in range or the supplies ran out. */
export function subItems(battle: Battle, unit: BattleUnit, school: SpellSchool): MenuItem[] {
  return spellsOf(unit, school).map((spell) => ({
    id: spell,
    label: spellButtonLabel(spell),
    enabled: hasAnyUse(battle, unit, spell),
    note: supplyShortNote(battle, unit, spell),
    choice: { kind: 'move', move: spell },
  }))
}

/** Where the cursor starts: the first item that can be used (Wait, at worst), with no submenu open. */
export function startCursor(items: MenuItem[]): MenuCursor {
  return { main: firstEnabled(items), open: null, sub: 0 }
}

/** The index of the first usable item, or 0 when none can be used. */
function firstEnabled(items: MenuItem[]): number {
  return Math.max(0, items.findIndex((item) => item.enabled))
}

/**
 * The next usable item going one way (`step` is +1 for down, -1 for up), wrapping round
 * the ends. Stays put when no other item can be used.
 */
function nextEnabled(items: MenuItem[], from: number, step: number): number {
  for (let tries = 1; tries <= items.length; tries++) {
    // The extra "+ items.length" keeps the remainder positive when going up past the top.
    const index = (from + step * tries + items.length * tries) % items.length
    if (items[index].enabled) return index
  }
  return from
}

/** Where the cursor goes after an arrow key (or WASD). */
export function cursorAfterDirection(cursor: MenuCursor, main: MenuItem[], subFor: SubItemsFor, direction: Direction): MenuCursor {
  const step = direction === 'down' ? 1 : direction === 'up' ? -1 : 0
  if (cursor.open) {
    if (direction === 'left') return { ...cursor, open: null }
    return step ? { ...cursor, sub: nextEnabled(subFor(cursor.open), cursor.sub, step) } : cursor
  }
  if (step) return { ...cursor, main: nextEnabled(main, cursor.main, step) }
  // Right opens the highlighted line's submenu, if it has one and it isn't greyed out.
  const choice = choiceAt(cursor, main, subFor)
  return direction === 'right' && choice.kind === 'open' ? openedOn(cursor, choice.school, subFor) : cursor
}

/** The cursor with a submenu opened, on its first usable line. */
export function openedOn(cursor: MenuCursor, school: SpellSchool, subFor: SubItemsFor): MenuCursor {
  return { ...cursor, open: school, sub: firstEnabled(subFor(school)) }
}

/** What Enter does on the line the cursor is on (nothing on a greyed-out one). */
export function choiceAt(cursor: MenuCursor, main: MenuItem[], subFor: SubItemsFor): PopupChoice {
  const item = cursor.open ? subFor(cursor.open)[cursor.sub] : main[cursor.main]
  return item?.enabled ? item.choice : { kind: 'none' }
}

/** The move the cursor is on (its range is tinted on the board), or null on Wait or a submenu line. */
export function highlightedMove(cursor: MenuCursor, main: MenuItem[], subFor: SubItemsFor): Move | null {
  const item = cursor.open ? subFor(cursor.open)[cursor.sub] : main[cursor.main]
  return item?.choice.kind === 'move' ? item.choice.move : null
}

/** Where the popup sits on the board, as CSS percentages, and which side of the unit it's on. */
export interface PopupPlacement {
  side: 'left' | 'right'
  style: { left?: string; right?: string; top?: string; bottom?: string }
}

/**
 * The popup goes beside the unit: to its right in the left half of the board, to its left in
 * the right half, so it stays on the board. It lines up with the unit's top in the top half and
 * grows upward from the unit's bottom in the bottom half, for the same reason.
 */
export function popupPlacement(tile: Tile, cols: number, rows: number): PopupPlacement {
  const percent = (share: number) => `${(share * 100) / cols}%`
  const rowPercent = (share: number) => `${(share * 100) / rows}%`
  const onLeftHalf = tile.x < cols / 2
  const onTopHalf = tile.y < rows / 2
  const across = onLeftHalf ? { left: percent(tile.x + 1) } : { right: percent(cols - tile.x) }
  const down = onTopHalf ? { top: rowPercent(tile.y) } : { bottom: rowPercent(rows - tile.y - 1) }
  return { side: onLeftHalf ? 'right' : 'left', style: { ...across, ...down } }
}
