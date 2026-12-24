/**
 * The list behind the Info tab's Animations page: every animation the game
 * has, grouped and labeled, so you can watch them all in one place.
 *
 * - Body: the bare hero body playing every hero row (idle, walk, swing, ...).
 * - Armor: each armor worn over the body, playing every hero row.
 * - Weapons: each weapon in the body's hand, playing only the rows its sheet
 *   draws (a sword has no shooting rows, a bow no swing). A weapon that
 *   smashes (the great hammer) is marked `smash`, so the page also plays its
 *   whole fight-card smash: the lean back, the held beat and the slam.
 * - Enemies: each enemy playing its own rows (idle, attack).
 * - Effects: each flying shot or spell glow, on its own.
 *
 * Pure: the caller passes the layout (public/art/sprites/layout.json) and a
 * way to look up names, so this never reads files and is easy to test.
 * Which picture each layer uses (custom or placeholder) is decided later,
 * when the page draws it.
 */
import { rowsOf, type EffectSheet, type SpriteLayout } from './spriteSheets'
import type { SpriteLayer } from './unitSprites'
import { SMASH_WEAPONS } from '../config/hammerSmash'

/** The parts of layout.json this needs: the frame grid plus the list of every sheet. */
export interface CatalogLayout extends SpriteLayout {
  armor: string[]
  /** Each weapon: the row it attacks with, and every row its sheet draws (older layouts leave `rows` out: then all hero rows). */
  weapons: { id: string; row: string; rows?: string[] }[]
  enemies: string[]
  effects: EffectSheet[]
}

/** How to turn an id into a name people read, like "plate-armor" into "Plate armor". */
export interface NameLookup {
  gear: (id: string) => string
  enemy: (id: string) => string
  effect: (id: string) => string
}

/** A character (layers stacked bottom first) and the rows to play, one figure per row. */
export interface FigureAnimation {
  type: 'figure'
  key: string
  label: string
  layers: SpriteLayer[]
  rows: string[]
  /** True for a weapon that smashes (the great hammer): its whole fight-card smash is shown too. */
  smash?: boolean
}

/** A shot or spell effect, played from its own one-row sheet. */
export interface EffectAnimation {
  type: 'effect'
  key: string
  label: string
  effect: EffectSheet
}

export type AnimationEntry = FigureAnimation | EffectAnimation

/** One heading on the page, like "Armor", and what's under it. */
export interface AnimationGroup {
  id: 'body' | 'armor' | 'weapons' | 'enemies' | 'effects'
  title: string
  entries: AnimationEntry[]
}

/** Every animation, in the order the page shows them. */
export function animationGroups(layout: CatalogLayout, names: NameLookup): AnimationGroup[] {
  return [bodyGroup(layout), armorGroup(layout, names), weaponGroup(layout, names), enemyGroup(layout, names), effectGroup(layout, names)]
}

// ---------------------------------------------------------------------------
// One heading each
// ---------------------------------------------------------------------------

/** The Body heading: the plain body sheet. */
function bodyGroup(layout: CatalogLayout): AnimationGroup {
  return { id: 'body', title: 'Body', entries: [bodyEntry(layout)] }
}

/** The Armor heading: one entry per armor sheet. */
function armorGroup(layout: CatalogLayout, names: NameLookup): AnimationGroup {
  return { id: 'armor', title: 'Armor', entries: layout.armor.map((id) => heroLayerEntry(layout, 'armor', id, names.gear(id))) }
}

/** The Weapons heading: one entry per weapon sheet. */
function weaponGroup(layout: CatalogLayout, names: NameLookup): AnimationGroup {
  const entries = layout.weapons.map(({ id, rows }) => withSmash(heroLayerEntry(layout, 'weapons', id, names.gear(id), rows), id))
  return { id: 'weapons', title: 'Weapons', entries }
}

/** The Enemies heading: one entry per enemy sheet. */
function enemyGroup(layout: CatalogLayout, names: NameLookup): AnimationGroup {
  return { id: 'enemies', title: 'Enemies', entries: layout.enemies.map((id) => enemyEntry(layout, id, names.enemy(id))) }
}

/** The Effects heading: one entry per effect sheet. */
function effectGroup(layout: CatalogLayout, names: NameLookup): AnimationGroup {
  return { id: 'effects', title: 'Effects', entries: layout.effects.map((effect) => effectEntry(effect, names.effect(effect.id))) }
}

// ---------------------------------------------------------------------------
// One entry each
// ---------------------------------------------------------------------------

/** The bare body, so the base animations can be seen with nothing on top. */
function bodyEntry(layout: CatalogLayout): FigureAnimation {
  return { type: 'figure', key: 'body', label: 'Body', layers: [{ kind: 'body' }], rows: layout.heroRows }
}

/** One armor or weapon sheet, drawn over the body so it's seen the way it looks in a battle. `rows` defaults to every hero row. */
function heroLayerEntry(layout: CatalogLayout, kind: 'armor' | 'weapons', id: string, label: string, rows = layout.heroRows): FigureAnimation {
  return { type: 'figure', key: `${kind}-${id}`, label, layers: [{ kind: 'body' }, { kind, id }], rows }
}

/** Marks the entry of a weapon that smashes (see SMASH_WEAPONS in src/config/hammerSmash.ts); others are left as they are. */
function withSmash(entry: FigureAnimation, weaponId: string): FigureAnimation {
  return SMASH_WEAPONS.includes(weaponId) ? { ...entry, smash: true } : entry
}

/** One enemy: its sheet is the whole figure, so it's a single layer. It plays every row its sheet has (the dragon's "breathe" too). */
function enemyEntry(layout: CatalogLayout, id: string, label: string): FigureAnimation {
  return { type: 'figure', key: `enemies-${id}`, label, layers: [{ kind: 'enemies', id }], rows: rowsOf(layout, 'enemies', id) }
}

/** One effect sheet. */
function effectEntry(effect: EffectSheet, label: string): EffectAnimation {
  return { type: 'effect', key: `effects-${effect.id}`, label, effect }
}
