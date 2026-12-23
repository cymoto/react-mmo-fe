/**
 * The encyclopedia: every weapon, armor, spell, miracle, garrison troop and enemy kind, with
 * what it does, as plain lines of text for the Info tab.
 *
 * It's built straight from the config files (src/config/), so changing a
 * number there changes what the Info tab says too.
 */
import { ENEMIES, type EnemyStats } from '../config/enemies'
import { DODGE_PER_AGILITY } from '../config/combat'
import { TAG_DESCRIPTIONS } from '../battle/ai/tags'
import { describeAbility } from '../battle/abilities'
import { SPELLS, type SpellId } from '../battle/spells'
import { describeReach } from '../battle/spellText'
import { formatCoins } from '../economy/coins'
import { describeBonus, gearInfo, type GearId } from '../gear/gear'
import { describeStatNeeds } from '../heroes/stats'
import { gearInSection, spellsOfSchool } from '../gear/storeSections'
import { TROOP_PRICES, TROOP_UPKEEP_PER_DAY } from '../config/garrison'
import { TROOP_KINDS, type TroopKind } from '../config/troops'
import { TROOP_LOADOUTS } from '../config/troopStats'
import { currentMoveRange } from '../battle/haste'
import { troopUnit } from '../battle/troops'
import { DEFAULT_CHALLENGE_RATING, DEFENSE_PER_CR, HP_GROWTH_PER_CR, POWER_PER_CR } from '../config/challengeRating'

/** One thing in the encyclopedia: its id (the screen uses it to find the picture), name and facts. */
export interface InfoEntry {
  id: string
  name: string
  facts: string[]
}

export interface InfoSection {
  id: 'melee' | 'ranged' | 'secondary' | 'armor' | 'spells' | 'miracles' | 'troops' | 'enemies'
  title: string
  /** What kind of picture the entries have, so the screen knows where to find it. */
  art: 'gear' | 'spell' | 'troop' | 'enemy'
  entries: InfoEntry[]
  /** A line under the heading that explains the whole section, or left out. */
  intro?: string
}

/** Every section of the Info tab, in order. */
export function infoSections(): InfoSection[] {
  return [
    { id: 'melee', title: 'Melee weapons', art: 'gear', entries: gearInSection('melee').map(gearEntry) },
    { id: 'ranged', title: 'Ranged weapons', art: 'gear', entries: gearInSection('ranged').map(gearEntry) },
    { id: 'secondary', title: 'Secondary weapons', art: 'gear', entries: gearInSection('secondary').map(gearEntry) },
    { id: 'armor', title: 'Armor', art: 'gear', entries: gearInSection('armor').map(gearEntry) },
    { id: 'spells', title: 'Spells', art: 'spell', entries: spellsOfSchool('spell').map(spellEntry) },
    { id: 'miracles', title: 'Miracles', art: 'spell', entries: spellsOfSchool('miracle').map(spellEntry) },
    {
      id: 'troops',
      title: 'Garrison troops',
      art: 'troop',
      intro: 'Hired at a village’s garrison. They guard the village and ride with its convoys, and you lead them when raiders attack.',
      entries: TROOP_KINDS.map(troopEntry),
    },
    {
      id: 'enemies',
      title: 'Enemies',
      art: 'enemy',
      intro: challengeRatingIntro(),
      entries: Object.entries(ENEMIES).map(([kind, stats]) => enemyEntry(kind, stats)),
    },
  ]
}

/** A weapon or armor: what it does, what it needs, and its price. */
function gearEntry(id: GearId): InfoEntry {
  const info = gearInfo(id)
  return {
    id,
    name: info.name,
    facts: [
      capitalize(describeBonus(id)),
      ...(info.slot === 'secondary' ? ['Carried in the secondary slot only, to switch to in battle'] : []),
      `Needs ${describeStatNeeds(info.needs) || 'nothing'}`,
      priceFact(info.price),
    ],
  }
}

/** A spell or miracle: its cost (in MP or Divinity, and the matching supply), what it hits, what it needs, and its price. */
function spellEntry(id: SpellId): InfoEntry {
  const info = SPELLS[id]
  return { id, name: info.name, facts: [spellCostFact(id), describeReach(id), spellNeedsFact(id), priceFact(info.price)] }
}

/** "Costs 3 MP and 3 magic crystals" for a spell, "Costs 3 Divinity and 3 reverence" for a miracle. */
function spellCostFact(id: SpellId): string {
  const { pays, cost } = SPELLS[id]
  return pays === 'mp' ? `Costs ${cost} MP and ${cost} magic crystals` : `Costs ${cost} Divinity and ${cost} reverence`
}

/** "Learn with Intelligence 3, cast with Agility 3" (the Agility part only when casting needs some). */
function spellNeedsFact(id: SpellId): string {
  const { learnNeeds, castAgility } = SPELLS[id]
  const cast = castAgility > 0 ? `, cast with Agility ${castAgility}` : ''
  return `Learn with ${describeStatNeeds(learnNeeds)}${cast}`
}

/** The id of a troop's entry, like "troop-guard" (a plain "mortarman" is an enemy kind's id too). */
export function troopEntryId(kind: TroopKind): string {
  return `troop-${kind}`
}

/** A garrison troop: its gear, miracles, battle numbers at garrison level 1, and what it costs to hire and keep. */
function troopEntry(kind: TroopKind): InfoEntry {
  const loadout = TROOP_LOADOUTS[kind]
  const spells = loadout.spells.length > 0 ? [`Knows ${loadout.spells.map((spell) => SPELLS[spell].name).join(', ')}`] : []
  return {
    id: troopEntryId(kind),
    name: loadout.name,
    facts: [
      `Wears ${gearInfo(loadout.armor).name} and carries a ${gearInfo(loadout.weapon).name}`,
      ...spells,
      `At garrison level 1: ${troopNumbersText(kind, 1)}`,
      `Hire for ${formatCoins(TROOP_PRICES[kind])}, then ${formatCoins(TROOP_UPKEEP_PER_DAY)} a day`,
    ],
  }
}

/**
 * A troop's battle numbers at a garrison level, like "HP 30 · Attack 8 ·
 * Defense 4 · Move 4 · Range 3" (with Divinity for a troop that knows
 * miracles, and "5-10" range for a mortar, which can't hit anyone close).
 * It's worked out from the troop's real battle unit (see battle/troops.ts),
 * so it always matches what the troop does in a fight. The garrison panel uses it too.
 */
export function troopNumbersText(kind: TroopKind, garrisonLevel: number): string {
  const unit = troopUnit(kind, garrisonLevel, `troop-${kind}-1`, { x: 0, y: 0 })
  const parts = [`HP ${unit.maxHp}`]
  if (TROOP_LOADOUTS[kind].spells.length > 0) parts.push(`Divinity ${unit.maxDivinity}`)
  const range = unit.minAttackRange > 1 ? `${unit.minAttackRange}-${unit.attackRange}` : String(unit.attackRange)
  parts.push(`Attack ${unit.attack}`, `Defense ${unit.defense}`, `Move ${currentMoveRange(unit)}`, `Range ${range}`)
  return parts.join(' · ')
}

/** An enemy kind: its fighting numbers, class, what's special about it, and how its AI behaves. */
function enemyEntry(kind: string, stats: EnemyStats): InfoEntry {
  return {
    id: kind,
    name: stats.name,
    facts: [enemyFightingFact(stats), enemyMovementFact(stats), ...enemySpecialFacts(stats), enemyBehaviourFact(stats)],
  }
}

/** "At CR 1: HP 12 · Attack 3 · Defense 1 · Resistance 0" (or "Magic attack 3" for an enemy whose hits are magic). */
function enemyFightingFact(stats: EnemyStats): string {
  const hit = stats.attackKind === 'magic' ? `Magic attack ${stats.spellPower}` : `Attack ${stats.attack}`
  return `At CR ${DEFAULT_CHALLENGE_RATING}: HP ${stats.hp} · ${hit} · Defense ${stats.defense} · Resistance ${stats.resistance}`
}

/**
 * What challenge rating (CR) does to enemies, with the numbers from
 * src/config/challengeRating.ts, so the text always matches the rule.
 */
function challengeRatingIntro(): string {
  const hpPercent = Math.round(HP_GROWTH_PER_CR * 100)
  const crPerDefense = Math.round(1 / DEFENSE_PER_CR)
  return (
    `Enemy stats depend on the quest’s challenge rating (CR). Every quest is CR ${DEFAULT_CHALLENGE_RATING} for now, and the stats below are at CR ${DEFAULT_CHALLENGE_RATING}. ` +
    `Each CR above 1 adds ${hpPercent}% of the CR 1 HP, +${POWER_PER_CR} attack, spell power and miracle power (only the kinds it has), ` +
    `and +1 defense and resistance every ${crPerDefense} CR.`
  )
}

/** How far it walks and hits, and how its Agility helps it dodge. */
function enemyMovementFact(stats: EnemyStats): string {
  const dodgePercent = Math.round(DODGE_PER_AGILITY * 100)
  const range = stats.minRange > 1 ? `${stats.minRange} to ${stats.range}` : String(stats.range)
  return `Moves ${stats.move} · Range ${range} · Agility ${stats.agility} (dodges ${dodgePercent}% of physical hits for each point it has over the attacker)`
}

/** Only the facts that apply to this kind: its class, ability, shooting rule and spells. */
function enemySpecialFacts(stats: EnemyStats): string[] {
  const facts: string[] = []
  if (stats.enemyClass) facts.push(`Class: ${stats.enemyClass}`)
  if (stats.ability) facts.push(`Ability: ${describeAbility(stats.ability)}`)
  if (stats.cantMoveAndShoot) facts.push("Can't move and shoot")
  if (stats.arcs) facts.push('Shells arc over mountains')
  if (stats.noDodge) facts.push("Can't dodge")
  if (stats.spells.length > 0) facts.push(`Casts ${stats.spells.map((spell) => SPELLS[spell].name).join(', ')}`)
  return facts
}

/** "Behaves: ..." with what each of its AI tags makes it do. */
function enemyBehaviourFact(stats: EnemyStats): string {
  return `Behaves: ${stats.tags.map((tag) => TAG_DESCRIPTIONS[tag]).join(' ')}`
}

/** "Price: 1 silver". */
function priceFact(copper: number): string {
  return `Price: ${formatCoins(copper)}`
}

/** The text with its first letter made a capital, like "adds 3 attack" to "Adds 3 attack". */
function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
