/**
 * The list behind the Info tab's Animations page: every animation the game
 * has, grouped and labeled, so you can watch them all in one place.
 *
 * - Body: the bare body troops and bandits use, playing every hero row (idle, walk, swing, ...).
 * - Hero bodies: each bald hero body (one per gender and skin tone), playing every hero row.
 * - Hair: each hair style once, on a body of its gender, going round the colors
 *   so a few colors show too (every color of every style would be 56 cards).
 * - Armor: each armor (helmets and hoods, as troops wear it) over the body, playing every hero row.
 * - Hero armor: each armor drawn with no helmet or hood, worn by a hero in the default look.
 * - Unique heroes: each unique hero's own whole sheet (like Noelani's), playing every hero row,
 *   then her battle sheet if she has one (Noelani on her horse), playing its own rows.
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
import { heroLayers, type SpriteLayer } from './unitSprites'
import { hairSheetId, heroBodySheetId } from './heroLookSheets'
import { SMASH_WEAPONS } from '../config/hammerSmash'
import { HAIR_COLOR_IDS, HAIR_COLORS, HAIR_STYLE_IDS, HAIR_STYLES, HERO_GENDERS, SKIN_TONE_IDS, SKIN_TONES, type HairColor, type HairStyle, type HeroGender, type SkinTone } from '../config/heroLooks'
import { DEFAULT_HERO_LOOK } from '../heroes/heroLook'
import { UNIQUE_HEROES, type UniqueHeroId } from '../config/uniqueHeroes'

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
  id: 'body' | 'heroBodies' | 'hair' | 'armor' | 'heroArmor' | 'uniqueHeroes' | 'weapons' | 'enemies' | 'effects'
  title: string
  entries: AnimationEntry[]
}

/** Every animation, in the order the page shows them. */
export const animationGroups = (layout: CatalogLayout, names: NameLookup): AnimationGroup[] => {
  return [
    bodyGroup(layout),
    heroBodyGroup(layout),
    hairGroup(layout),
    armorGroup(layout, names),
    heroArmorGroup(layout, names),
    uniqueHeroGroup(layout),
    weaponGroup(layout, names),
    enemyGroup(layout, names),
    effectGroup(layout, names),
  ]
}

// ---------------------------------------------------------------------------
// One heading each
// ---------------------------------------------------------------------------

/** The Body heading: the plain body sheet. */
const bodyGroup = (layout: CatalogLayout): AnimationGroup => {
  return { id: 'body', title: 'Body', entries: [bodyEntry(layout)] }
}

/** The Hero bodies heading: one bald body per gender and skin tone (from src/config/heroLooks.ts). */
const heroBodyGroup = (layout: CatalogLayout): AnimationGroup => {
  const entries = HERO_GENDERS.flatMap((gender) => SKIN_TONE_IDS.map((skin) => heroBodyEntry(layout, gender, skin)))
  return { id: 'heroBodies', title: 'Hero bodies', entries }
}

/** The Hair heading: each style once, the nth style in the nth color (going round the colors). */
const hairGroup = (layout: CatalogLayout): AnimationGroup => {
  const entries = HAIR_STYLE_IDS.map((style, index) => hairEntry(layout, style, HAIR_COLOR_IDS[index % HAIR_COLOR_IDS.length]))
  return { id: 'hair', title: 'Hair', entries }
}

/** The Hero armor heading: each armor drawn with no head cover (layout.json's "heroArmor"; none in older layouts). */
const heroArmorGroup = (layout: CatalogLayout, names: NameLookup): AnimationGroup => {
  return { id: 'heroArmor', title: 'Hero armor', entries: (layout.heroArmor ?? []).map((id) => heroArmorEntry(layout, id, names.gear(id))) }
}

/**
 * The Unique heroes heading: each unique hero's own sheet (layout.json's "unique"; none in older
 * layouts), each followed by her battle sheet if the config gives her one and layout.json has it.
 */
const uniqueHeroGroup = (layout: CatalogLayout): AnimationGroup => {
  return { id: 'uniqueHeroes', title: 'Unique heroes', entries: (layout.unique ?? []).flatMap((id) => [uniqueHeroEntry(layout, id), ...battleSheetEntries(layout, id)]) }
}

/** The Armor heading: one entry per armor sheet. */
const armorGroup = (layout: CatalogLayout, names: NameLookup): AnimationGroup => {
  return { id: 'armor', title: 'Armor', entries: layout.armor.map((id) => heroLayerEntry(layout, 'armor', id, names.gear(id))) }
}

/** The Weapons heading: one entry per weapon sheet. */
const weaponGroup = (layout: CatalogLayout, names: NameLookup): AnimationGroup => {
  const entries = layout.weapons.map(({ id, rows }) => withSmash(heroLayerEntry(layout, 'weapons', id, names.gear(id), rows), id))
  return { id: 'weapons', title: 'Weapons', entries }
}

/** The Enemies heading: one entry per enemy sheet. */
const enemyGroup = (layout: CatalogLayout, names: NameLookup): AnimationGroup => {
  return { id: 'enemies', title: 'Enemies', entries: layout.enemies.map((id) => enemyEntry(layout, id, names.enemy(id))) }
}

/** The Effects heading: one entry per effect sheet. */
const effectGroup = (layout: CatalogLayout, names: NameLookup): AnimationGroup => {
  return { id: 'effects', title: 'Effects', entries: layout.effects.map((effect) => effectEntry(effect, names.effect(effect.id))) }
}

// ---------------------------------------------------------------------------
// One entry each
// ---------------------------------------------------------------------------

/** The bare troops' body, so the base animations can be seen with nothing on top. */
const bodyEntry = (layout: CatalogLayout): FigureAnimation => {
  return { type: 'figure', key: 'body', label: 'Body (troops and bandits)', layers: [{ kind: 'body' }], rows: layout.heroRows }
}

/** What people call each gender on the page. */
const GENDER_WORDS: Record<HeroGender, string> = { male: 'Man', female: 'Woman' }

/** One bald hero body, like "Woman, tan skin". */
const heroBodyEntry = (layout: CatalogLayout, gender: HeroGender, skin: SkinTone): FigureAnimation => {
  const id = heroBodySheetId(gender, skin)
  const label = `${GENDER_WORDS[gender]}, ${SKIN_TONES[skin].name.toLowerCase()} skin`
  return { type: 'figure', key: `heroBodies-${id}`, label, layers: [{ kind: 'body', id }], rows: layout.heroRows }
}

/** One hair style in one color, on a body of the style's gender (default skin), like "Bob hair (teal)". */
const hairEntry = (layout: CatalogLayout, style: HairStyle, color: HairColor): FigureAnimation => {
  const body = heroBodySheetId(HAIR_STYLES[style].gender, DEFAULT_HERO_LOOK.skin)
  const label = `${HAIR_STYLES[style].name} hair (${HAIR_COLORS[color].name.toLowerCase()})`
  const layers: SpriteLayer[] = [{ kind: 'body', id: body }, { kind: 'hair', id: hairSheetId(style, color) }]
  return { type: 'figure', key: `hair-${style}`, label, layers, rows: layout.heroRows }
}

/** One hero armor, worn by a hero in the default look (body, armor, hair), the way it looks in a battle. */
const heroArmorEntry = (layout: CatalogLayout, id: string, label: string): FigureAnimation => {
  return { type: 'figure', key: `heroArmor-${id}`, label, layers: heroLayers(DEFAULT_HERO_LOOK, id, null), rows: layout.heroRows }
}

/** One unique hero, her whole sheet, labelled with her name from src/config/uniqueHeroes.ts (her id if the config has none). */
const uniqueHeroEntry = (layout: CatalogLayout, id: string): FigureAnimation => {
  const label = UNIQUE_HEROES[id as UniqueHeroId]?.name ?? id
  return { type: 'figure', key: `unique-${id}`, label, layers: [{ kind: 'unique', id }], rows: layout.heroRows }
}

/**
 * A unique hero's battle sheet (Noelani on her horse), right after her standing one, playing its own
 * rows: none when the config gives her none, or layout.json doesn't list it (an older layout).
 */
const battleSheetEntries = (layout: CatalogLayout, heroId: string): FigureAnimation[] => {
  const hero = UNIQUE_HEROES[heroId as UniqueHeroId]
  const sheetId = hero?.battleSheet?.id
  if (!sheetId || !layout.battleSheets?.[sheetId]) return []
  const label = `${hero.name} in battle`
  return [{ type: 'figure', key: `unique-${sheetId}`, label, layers: [{ kind: 'unique', id: sheetId }], rows: rowsOf(layout, 'unique', sheetId) }]
}

/** One armor or weapon sheet, drawn over the body so it's seen the way it looks in a battle. `rows` defaults to every hero row. */
const heroLayerEntry = (layout: CatalogLayout, kind: 'armor' | 'weapons', id: string, label: string, rows = layout.heroRows): FigureAnimation => {
  return { type: 'figure', key: `${kind}-${id}`, label, layers: [{ kind: 'body' }, { kind, id }], rows }
}

/** Marks the entry of a weapon that smashes (see SMASH_WEAPONS in src/config/hammerSmash.ts); others are left as they are. */
const withSmash = (entry: FigureAnimation, weaponId: string): FigureAnimation => {
  return SMASH_WEAPONS.includes(weaponId) ? { ...entry, smash: true } : entry
}

/** One enemy: its sheet is the whole figure, so it's a single layer. It plays every row its sheet has (the dragon's "breathe" too). */
const enemyEntry = (layout: CatalogLayout, id: string, label: string): FigureAnimation => {
  return { type: 'figure', key: `enemies-${id}`, label, layers: [{ kind: 'enemies', id }], rows: rowsOf(layout, 'enemies', id) }
}

/** One effect sheet. */
const effectEntry = (effect: EffectSheet, label: string): EffectAnimation => {
  return { type: 'effect', key: `effects-${effect.id}`, label, effect }
}
