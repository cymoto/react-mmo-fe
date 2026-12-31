/**
 * The action popup's menu, as plain data and functions (ActionPopup.tsx draws it,
 * useActionPopup.ts keeps where the cursor is). After an adventurer walks, the
 * popup next to them offers:
 *
 *   Shoot               only for the default captain on a ship's deck: his pistol (his sword is Attack)
 *   Shoot (2 left)      only for Noelani: her twin pistols' shots left this turn (she has no Attack line)
 *   Attack (or Shoot)   a normal attack; greyed out when nobody is in reach ("Punch" for Vairess: her
 *                       lunge and punch, see uniqueHeroes/combat/lunge.ts)
 *   Dash                only for Noelani: a straight line to a free tile (see uniqueHeroes/combat/dash.ts)
 *   Spell  ▸            opens a submenu of their spells; greyed out when they know none
 *   Miracle ▸           the same for miracles (neither shows for a hero with Fae talents, Vairess:
 *                       her "Fae talents" line takes their place)
 *   Fae talents ▸       only for Vairess: her talents (see talentMenu.ts)
 *   Bodyguard ▸         only for Penelope: pick an ally next to her to guard (see bodyguardMenu.ts)
 *   Wait                ends their go without acting
 *
 * The arrow keys (or WASD) move a cursor through it: up and down move, right opens
 * a submenu, left closes it. Greyed-out items are skipped. Enter picks (choiceAt).
 */
import type { Battle } from '../../../battle/battleState'
import { needsAim } from '../../../battle/minigames/aimAttempt'
import { isPistolAndSword } from '../../../battle/boarding/pirateCaptain'
import { SPELLS, type SpellSchool } from '../../../battle/magic/spells'
import type { BattleUnit } from '../../../battle/units'
import type { Direction } from '../../shared/keyboard/keys'
import { spellButtonLabel, supplyShortNote } from '../battleText'
import type { ItemPreview, Move } from './battleModes'
import { hasAnyUse } from './battleTargets'
import type { ItemId } from '../../../items/items'
import { itemMenuLine, itemSubItems } from './itemMenu'
import { dashOf, hasFists, hasTalents, hasTwinPistols } from '../../../uniqueHeroes/combat/uniqueHeroUnit'
import { dashTurnsToWait } from '../../../uniqueHeroes/combat/dashWait'
import { shotsLeft } from '../../../uniqueHeroes/combat/twinPistols'
import type { FaeTalentId } from '../../../config/faeTalents'
import { talentMenuLines, talentSubItems } from './talentMenu'
import { bodyguardMenuLines, bodyguardSubItems } from './bodyguardMenu'

/** Which submenu a line opens: the spells, the miracles, the items the unit carries, Vairess's Fae talents, or Penelope's allies to guard. */
export type Submenu = SpellSchool | 'item' | 'talent' | 'guard'

/**
 * What picking a line does: use a move (then pick a target), open a submenu, use an item on
 * someone straight away, wait, or nothing (greyed out).
 */
export type PopupChoice =
  | { kind: 'move'; move: Move }
  | { kind: 'open'; submenu: Submenu }
  | { kind: 'item'; item: ItemId; target: string }
  /** A Fae talent Vairess uses on herself (Sparkleshield, Fae trick), straight away. */
  | { kind: 'talent'; talent: FaeTalentId }
  /** Penelope guards this ally (by id) with Bodyguard, straight away. */
  | { kind: 'guard'; ally: string }
  | { kind: 'wait' }
  | { kind: 'none' }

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
  open: Submenu | null
  sub: number
}

/** A submenu's lines: spells, miracles or items (given by the caller, so they're worked out only when needed). */
export type SubItemsFor = (submenu: Submenu) => MenuItem[]

/**
 * The main menu for this unit: Attack (Shoot with a ranged weapon), Spell, Miracle, Item, Wait.
 * The default captain gets a Shoot line for his pistol first (see battle/boarding/captainTurn.ts).
 * Noelani gets "Shoot (2 left)" for her twin pistols in place of Attack, and a Dash line (see src/uniqueHeroes/combat/).
 */
export const mainItems = (battle: Battle, unit: BattleUnit): MenuItem[] => {
  return [
    ...pistolItems(battle, unit),
    ...attackItems(battle, unit),
    ...dashItems(battle, unit),
    ...magicItems(unit),
    ...talentMenuLines(unit),
    ...bodyguardMenuLines(battle, unit),
    itemMenuLine(unit),
    { id: 'wait', label: 'Wait', enabled: true, choice: { kind: 'wait' } },
  ]
}

/** One line that uses a move: greyed out when it can't be used on anyone from here (or the supplies ran out). */
const moveItem = (battle: Battle, unit: BattleUnit, move: 'attack' | 'pistol' | 'dash', label: string): MenuItem => {
  return { id: move, label, enabled: hasAnyUse(battle, unit, move), note: supplyShortNote(battle, unit, move), choice: { kind: 'move', move } }
}

/** The Shoot line for a unit with a pistol and a sword (the default captain), "Shoot (2 left)" for Noelani's twin pistols, or nothing for anyone else. */
const pistolItems = (battle: Battle, unit: BattleUnit): MenuItem[] => {
  if (hasTwinPistols(unit)) return [moveItem(battle, unit, 'pistol', `Shoot (${shotsLeft(unit)} left)`)]
  return isPistolAndSword(unit) ? [moveItem(battle, unit, 'pistol', 'Shoot')] : []
}

/** The Attack (or Shoot) line, for everyone but Noelani: her normal attack is her Shoot line. */
const attackItems = (battle: Battle, unit: BattleUnit): MenuItem[] => {
  return hasTwinPistols(unit) ? [] : [moveItem(battle, unit, 'attack', attackLabel(unit))]
}

/**
 * The Dash line for a unit with Dash (Noelani), greyed out when there's nowhere to land; nothing for anyone else.
 * While Dash waits after her last one it's greyed out too, saying when it's back: "Dash (ready in 2 turns)".
 */
const dashItems = (battle: Battle, unit: BattleUnit): MenuItem[] => {
  const dash = dashOf(unit)
  if (!dash) return []
  const wait = dashTurnsToWait(unit)
  if (wait > 0) return [{ id: 'dash', label: `${dash.name} (${readyText(wait)})`, enabled: false, choice: { kind: 'move', move: 'dash' } }]
  return [moveItem(battle, unit, 'dash', dash.name)]
}

/** When a waiting skill is back, in words: "ready next turn" for 1, "ready in 2 turns" for more. */
export const readyText = (turns: number): string => {
  return turns === 1 ? 'ready next turn' : `ready in ${turns} turns`
}

/**
 * "Shoot" for a weapon that fires from range (a bow, musket, hand crossbow, mortar or
 * throwing knives: every attack that goes through the aiming game), "Punch" for fists
 * (Vairess), "Attack" otherwise.
 */
export const attackLabel = (unit: BattleUnit): string => {
  if (hasFists(unit)) return 'Punch'
  return needsAim(unit) ? 'Shoot' : 'Attack'
}

/** The Spell and Miracle lines, or none for a hero with Fae talents (Vairess: she learns no spells, n). */
const magicItems = (unit: BattleUnit): MenuItem[] => {
  if (hasTalents(unit)) return []
  return [schoolItem(unit, 'spell', 'Spell'), schoolItem(unit, 'miracle', 'Miracle')]
}

/** The Spell or Miracle line: it opens the submenu, and is greyed out when the unit knows none of that school. */
const schoolItem = (unit: BattleUnit, school: SpellSchool, label: string): MenuItem => {
  return { id: school, label: `${label} ▸`, enabled: spellsOf(unit, school).length > 0, choice: { kind: 'open', submenu: school } }
}

/** The unit's spells of one school (spells or miracles), in the order they learned them. */
const spellsOf = (unit: BattleUnit, school: SpellSchool) => {
  return unit.spells.filter((spell) => SPELLS[spell].school === school)
}

/**
 * A submenu: for spells or miracles, one line per spell of that school, greyed out when nobody is in
 * range or the supplies ran out; for items, the items the unit carries (see itemMenu.ts).
 */
export const subItems = (battle: Battle, unit: BattleUnit, submenu: Submenu): MenuItem[] => {
  if (submenu === 'item') return itemSubItems(battle, unit)
  if (submenu === 'talent') return talentSubItems(battle, unit)
  if (submenu === 'guard') return bodyguardSubItems(battle, unit)
  return spellsOf(unit, submenu).map((spell) => ({
    id: spell,
    label: spellButtonLabel(spell),
    enabled: hasAnyUse(battle, unit, spell),
    note: supplyShortNote(battle, unit, spell),
    choice: { kind: 'move', move: spell },
  }))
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

/** What Enter does on the line the cursor is on (nothing on a greyed-out one). */
export const choiceAt = (cursor: MenuCursor, main: MenuItem[], subFor: SubItemsFor): PopupChoice => {
  const item = cursor.open ? subFor(cursor.open)[cursor.sub] : main[cursor.main]
  return item?.enabled ? item.choice : { kind: 'none' }
}

/** The item line the cursor is on, like "Potion → Bran" (its range is tinted on the board), or null on any other line. */
export const highlightedItem = (cursor: MenuCursor, main: MenuItem[], subFor: SubItemsFor): ItemPreview | null => {
  const item = cursor.open ? subFor(cursor.open)[cursor.sub] : main[cursor.main]
  return item?.choice.kind === 'item' ? { item: item.choice.item, target: item.choice.target } : null
}

/** The move the cursor is on (its range is tinted on the board), or null on Wait, an item or a line that opens a submenu. */
export const highlightedMove = (cursor: MenuCursor, main: MenuItem[], subFor: SubItemsFor): Move | null => {
  const item = cursor.open ? subFor(cursor.open)[cursor.sub] : main[cursor.main]
  return item?.choice.kind === 'move' ? item.choice.move : null
}
