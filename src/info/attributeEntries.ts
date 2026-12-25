/**
 * Encyclopedia entries for the six attributes (stats): what each one does.
 *
 * Every number comes from the config files (src/config/) and every list
 * (which weapons need it, which spells it unlocks) from the gear and spell
 * catalogs, so the text changes with the game.
 *
 * Each stat gets two kinds of lines:
 * - its own rules, written below in STAT_RULES (damage, HP, dodge, MP...),
 * - lists built the same way for every stat (gear that needs it, spells it
 *   unlocks, gear that raises it, quest choices that check it).
 */
import { DIVINITY_PER_FAITH, HP_PER_STRENGTH, HP_PER_TOUGHNESS, MP_PER_INTELLIGENCE, MP_PER_WISDOM } from '../config/adventurers'
import { DEFAULT_STEADY_STAT, FOCUS_MAX, FOCUS_PER_WISDOM, SMOOTH_MAX, SMOOTH_PER_WISDOM, STEADY_MAX, STEADY_PER_POINT, STEADY_STAT_BY_AMMO } from '../config/aimingGame'
import { ARMOR_WEIGHTS } from '../config/armor'
import {
  AGILITY_PER_EXTRA_MOVE,
  BASE_DAMAGE,
  BASE_MOVE,
  DODGE_PER_AGILITY,
  MAX_DAMAGE_SPREAD,
  MAX_DODGE,
  SPREAD_CUT_PER_WISDOM,
} from '../config/combat'
import { HEAL_BASE, HEAL_PER_POWER } from '../config/miracles'
import { focusWeaponName, unfocusedPercent } from '../battle/magic/castingFocus'
import { CALM_MAX, CALM_PER_STRENGTH, CALM_PER_TOUGHNESS } from '../config/strikeGame'
import { FOREST_DODGE } from '../config/terrain'
import { SPELL_IDS, SPELLS } from '../battle/magic/spells'
import { GEAR_IDS, gearInfo, type GearInfo } from '../gear/gear'
import { STAT_INFO, STAT_NAMES, type StatName } from '../heroes/stats'
import { STORY } from '../quests/story/library'
import { statForCode } from '../quests/story/statCodes'
import type { Condition, StoryChoice } from '../quests/story/types'
import { capitalize, type InfoEntry } from './infoEntry'

/** Every stat, in the order screens list them. */
export function attributeEntries(): InfoEntry[] {
  return STAT_NAMES.map(attributeEntry)
}

/** One stat: what it does in a line, its own rules, then the lists built for every stat. */
export function attributeEntry(stat: StatName): InfoEntry {
  const info = STAT_INFO[stat]
  return {
    id: `stat-${stat}`,
    name: `${info.label} (${info.short})`,
    facts: [`${info.does}.`, ...STAT_RULES[stat](), ...listFacts(stat)],
  }
}

// ---------------------------------------------------------------------------
// Each stat's own rules
// ---------------------------------------------------------------------------

/** A share as a whole percent, like "5%" for 0.05. */
function percent(share: number): string {
  return `${Math.round(share * 100)}%`
}

/** What a stat does on its own, as lines. Functions, so the lists are only built when the tab asks. */
const STAT_RULES: Record<StatName, () => string[]> = {
  strength: () => [
    `Physical attack: Strength + the weapon’s attack (unless the weapon hits with another stat). A hit’s damage is ${BASE_DAMAGE} + attack − the target’s defense, at least 1`,
    `+${HP_PER_STRENGTH} most HP per point`,
    strikeSliderFact(CALM_PER_STRENGTH, 'Toughness'),
  ],
  agility: () => [
    `In battle a hero dodges ${percent(DODGE_PER_AGILITY)} of physical hits for each point over the attacker (${percent(MAX_DODGE)} at most; a forest adds ${percent(FOREST_DODGE)})`,
    `Moves ${BASE_MOVE} tiles a turn, +1 for every ${AGILITY_PER_EXTRA_MOVE} Agility`,
    aimFact('agility'),
    'On the aiming card: the more Agility an enemy has, the further, faster and jerkier it moves, so it’s harder to hit',
    `Armor takes it away while worn: ${armorAgilityCosts()}`,
  ],
  toughness: () => [
    'Cuts physical damage taken by 1 per point (on top of the armor’s cut)',
    `+${HP_PER_TOUGHNESS} most HP per point`,
    strikeSliderFact(CALM_PER_TOUGHNESS, 'Strength'),
  ],
  wisdom: () => [
    `Cuts magic damage taken by 1 per point (it is your resistance): magic damage is ${BASE_DAMAGE} + power − resistance, at least 1`,
    `+${MP_PER_WISDOM} most MP per point`,
    'MP back at the start of each turn: half your Wisdom, rounded down',
    `Steadier hits: a hit can roll up to ${percent(MAX_DAMAGE_SPREAD)} higher or lower, ${percent(SPREAD_CUT_PER_WISDOM)} less per point`,
    aimFact('wisdom'),
  ],
  intelligence: () => [
    `Spell power: Intelligence + gear. A damage spell hits for ${BASE_DAMAGE} + spell power − the target’s resistance, at least 1, full strength only with ${focusWeaponName('spell')} in hand (${unfocusedPercent()} without)`,
    `+${MP_PER_INTELLIGENCE} most MP per point`,
  ],
  faith: () => [
    `Miracle power: Faith + gear. Heal gives back ${HEAL_BASE} + ${HEAL_PER_POWER} × miracle power HP, full strength only with ${focusWeaponName('miracle')} in hand (${unfocusedPercent()} without)`,
    `+${DIVINITY_PER_FAITH} most Divinity per point (Divinity pays for miracles)`,
  ],
}

/** The strike slider line for Strength or Toughness (they calm the marker together). */
function strikeSliderFact(perPoint: number, otherStat: string): string {
  return `Strike slider (the melee timing game): the marker moves ${percent(perPoint)} calmer per point (with ${otherStat}, ${percent(CALM_MAX)} at most)`
}

/** The aiming line for one stat: it steadies the crosshair for the ranged weapons it covers (Agility for bows, Wisdom for the rest). */
function aimFact(stat: 'agility' | 'wisdom'): string {
  const weapons = gearNames((info) => info.slot === 'weapon' && (info.range ?? 1) > 1 && steadyStatOfAmmo(info.ammo?.kind) === stat)
  return (
    `Aiming (${weapons}): per point, the crosshair drifts ${percent(STEADY_PER_POINT)} less far (${percent(STEADY_MAX)} at most), ` +
    `wanders ${percent(SMOOTH_PER_WISDOM)} less random (${percent(SMOOTH_MAX)} at most), and keeps settling ${percent(FOCUS_PER_WISDOM)} of the way onto the target (${percent(FOCUS_MAX)} at most)`
  )
}

/** Which stat steadies aiming with a weapon that fires this ammo (see STEADY_STAT_BY_AMMO). */
function steadyStatOfAmmo(ammo: string | undefined): 'agility' | 'wisdom' {
  return (ammo ? STEADY_STAT_BY_AMMO[ammo] : undefined) ?? DEFAULT_STEADY_STAT
}

/** "Light armor −1, Medium armor −3, Heavy armor −5". */
function armorAgilityCosts(): string {
  return Object.entries(ARMOR_WEIGHTS)
    .map(([weight, rules]) => `${capitalize(weight)} armor −${rules.agilityCost}`)
    .join(', ')
}

// ---------------------------------------------------------------------------
// Lists built the same way for every stat
// ---------------------------------------------------------------------------

/** Every list line that has something in it for this stat. */
function listFacts(stat: StatName): string[] {
  const lists: [string, string][] = [
    ['Weapons that hit with it instead of Strength', gearNames((info) => info.attackStat === stat && stat !== 'strength')],
    ['Needed to wield', needsList(stat, 'weapon')],
    ['Needed to wear', needsList(stat, 'armor')],
    ['Raised by', raisedByList(stat)],
    ['To learn', learnList(stat)],
    ['To cast', stat === 'agility' ? castList() : ''],
    ['Quest choices that need it', questChoicesText(stat)],
  ]
  return lists.filter(([, list]) => list !== '').map(([label, list]) => `${label}: ${list}`)
}

/** Names of the gear that fits, joined: "Dagger, Parrying knife". */
function gearNames(fits: (info: GearInfo) => boolean): string {
  return GEAR_IDS.map(gearInfo)
    .filter(fits)
    .map((info) => info.name)
    .join(', ')
}

/** "Short sword 3, Great axe 6": the weapons (or armor) that need this stat, with how much. */
function needsList(stat: StatName, slot: GearInfo['slot']): string {
  return GEAR_IDS.map(gearInfo)
    .filter((info) => info.slot === slot && info.needs[stat])
    .map((info) => `${info.name} ${info.needs[stat]}`)
    .join(', ')
}

/** "Combat suit +2": gear that raises this stat while worn. */
function raisedByList(stat: StatName): string {
  return GEAR_IDS.map(gearInfo)
    .filter((info) => (info.statBonus?.[stat] ?? 0) > 0)
    .map((info) => `${info.name} +${info.statBonus?.[stat]}`)
    .join(', ')
}

/** "Firebolt 3, Haste 3": the spells and miracles that need this stat to learn. */
function learnList(stat: StatName): string {
  return SPELL_IDS.map((id) => SPELLS[id])
    .filter((spell) => spell.learnNeeds[stat])
    .map((spell) => `${spell.name} ${spell.learnNeeds[stat]}`)
    .join(', ')
}

/** "Firebolt 3, Haste 2": the spells that need Agility (after armor) to cast. */
function castList(): string {
  return SPELL_IDS.map((id) => SPELLS[id])
    .filter((spell) => spell.castAgility > 0)
    .map((spell) => `${spell.name} ${spell.castAgility}`)
    .join(', ')
}

/** "6 (Faith 5)": how many quest choices (events' and shared) only show when someone has enough of this stat. */
function questChoicesText(stat: StatName): string {
  const needs = allQuestChoices()
    .map((choice) => statNeedIn(choice.requires, stat))
    .filter((need): need is number => need !== undefined)
  if (needs.length === 0) return ''
  const lowest = Math.min(...needs)
  const highest = Math.max(...needs)
  const range = lowest === highest ? `${lowest}` : `${lowest} to ${highest}`
  return `${needs.length} (${STAT_INFO[stat].label} ${range})`
}

/** Every choice of every event, and the shared choices. */
function allQuestChoices(): StoryChoice[] {
  return [...STORY.events.flatMap((event) => event.choices), ...STORY.rules]
}

/** The "atLeast" of a { stat, atLeast } condition on this stat, or undefined for any other condition. */
function statNeedIn(condition: Condition | undefined, stat: StatName): number | undefined {
  if (typeof condition !== 'object' || statForCode(condition.stat) !== stat) return undefined
  return typeof condition.atLeast === 'number' ? condition.atLeast : undefined
}
