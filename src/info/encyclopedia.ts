/**
 * The encyclopedia: every weapon, armor, spell, miracle and enemy kind, with
 * what it does, as plain lines of text for the Info tab.
 *
 * It's built straight from the config files (src/config/), so changing a
 * number there changes what the Info tab says too.
 */
import { BARRIER_BLOCK, BARRIER_TURNS } from '../config/miracles'
import { ENEMIES, type EnemyStats } from '../config/enemies'
import { DODGE_PER_AGILITY } from '../config/combat'
import { TAG_DESCRIPTIONS } from '../battle/ai/tags'
import { describeAbility } from '../battle/abilities'
import { SPELLS, type SpellId } from '../battle/spells'
import { formatCoins } from '../economy/coins'
import { describeBonus, gearInfo, type GearId } from '../gear/gear'
import { STAT_INFO, type StatName } from '../heroes/stats'
import { gearInSection, spellsOfSchool } from '../gear/storeSections'

/** One thing in the encyclopedia: its id (the screen uses it to find the picture), name and facts. */
export interface InfoEntry {
  id: string
  name: string
  facts: string[]
}

export interface InfoSection {
  id: 'melee' | 'ranged' | 'armor' | 'spells' | 'miracles' | 'enemies'
  title: string
  /** What kind of picture the entries have, so the screen knows where to find it. */
  art: 'gear' | 'spell' | 'enemy'
  entries: InfoEntry[]
}

/** Every section of the Info tab, in order. */
export function infoSections(): InfoSection[] {
  return [
    { id: 'melee', title: 'Melee weapons', art: 'gear', entries: gearInSection('melee').map(gearEntry) },
    { id: 'ranged', title: 'Ranged weapons', art: 'gear', entries: gearInSection('ranged').map(gearEntry) },
    { id: 'armor', title: 'Armor', art: 'gear', entries: gearInSection('armor').map(gearEntry) },
    { id: 'spells', title: 'Spells', art: 'spell', entries: spellsOfSchool('spell').map(spellEntry) },
    { id: 'miracles', title: 'Miracles', art: 'spell', entries: spellsOfSchool('miracle').map(spellEntry) },
    { id: 'enemies', title: 'Enemies', art: 'enemy', entries: Object.entries(ENEMIES).map(([kind, stats]) => enemyEntry(kind, stats)) },
  ]
}

/** A weapon or armor: what it does, what it needs, and its price. */
function gearEntry(id: GearId): InfoEntry {
  const info = gearInfo(id)
  return {
    id,
    name: info.name,
    facts: [capitalize(describeBonus(id)), `Needs ${statList(info.needs) || 'nothing'}`, `Price: ${formatCoins(info.price)}`],
  }
}

/** A spell or miracle: its cost (in MP or Divinity, and the matching supply), what it hits, what it needs, and its price. */
function spellEntry(id: SpellId): InfoEntry {
  const info = SPELLS[id]
  const cost =
    info.pays === 'mp' ? `Costs ${info.cost} MP and ${info.cost} magic crystals` : `Costs ${info.cost} Divinity and ${info.cost} reverence`
  const cast = info.castAgility > 0 ? `, cast with Agility ${info.castAgility}` : ''
  return { id, name: info.name, facts: [cost, describeReach(id), `Learn with ${statList(info.learnNeeds)}${cast}`, `Price: ${formatCoins(info.price)}`] }
}

/** What a spell hits, in a few words. */
export function describeReach(spell: SpellId): string {
  const { targets, range, effect } = SPELLS[spell]
  if (targets === 'area') return `Hits every enemy in a 3 x 3 area up to ${range} away`
  if (targets === 'line') return `Shoots ${range} tiles in a straight line and hits the first one in the way`
  if (effect === 'barrier') return `Shields someone up to ${range} away: they take ${BARRIER_BLOCK} less damage from each hit for ${BARRIER_TURNS} turns`
  if (targets === 'ally') return `Heals someone up to ${range} away`
  return `Hits one enemy up to ${range} away`
}

/** An enemy kind: its fighting numbers, class, what's special about it, and how its AI behaves. */
function enemyEntry(kind: string, stats: EnemyStats): InfoEntry {
  const hit = stats.attackKind === 'magic' ? `Magic attack ${stats.spellPower}` : `Attack ${stats.attack}`
  const facts = [
    `HP ${stats.hp} · ${hit} · Defense ${stats.defense} · Resistance ${stats.resistance}`,
    `Moves ${stats.move} · Range ${stats.range} · Agility ${stats.agility} (dodges ${Math.round(DODGE_PER_AGILITY * 100)}% of physical hits for each point it has over the attacker)`,
  ]
  if (stats.enemyClass) facts.push(`Class: ${stats.enemyClass}`)
  if (stats.ability) facts.push(`Ability: ${describeAbility(stats.ability)}`)
  if (stats.cantMoveAndShoot) facts.push("Can't move and shoot")
  if (stats.spells.length > 0) facts.push(`Casts ${stats.spells.map((spell) => SPELLS[spell].name).join(', ')}`)
  facts.push(`Behaves: ${stats.tags.map((tag) => TAG_DESCRIPTIONS[tag]).join(' ')}`)
  return { id: kind, name: stats.name, facts }
}

/** "Strength 3, Toughness 4". */
function statList(needs: Partial<Record<StatName, number>>): string {
  return (Object.entries(needs) as [StatName, number][]).map(([stat, lowest]) => `${STAT_INFO[stat].label} ${lowest}`).join(', ')
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
