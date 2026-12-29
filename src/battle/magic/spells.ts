/**
 * Spells and miracles in battle.
 *
 * Adventurers buy them at the temple (see spellbook.ts):
 * - A spell costs MP. Learning it needs Intelligence, and casting it needs
 *   Agility, so heavy armor (which takes Agility away) makes spells hard to
 *   use unless the caster's Agility is very high.
 * - A miracle costs Divinity. Learning it needs Faith. Heal gives back HP;
 *   Barrier makes the target take less damage for a few turns (see barrier.ts);
 *   Determination makes the quick-time games easier for a few turns (see determination.ts).
 *
 * This file says what each spell is and who can cast it on whom. What a cast
 * does (the damage, the heal, the log line) is in spellEffects.ts.
 *
 * The spells and their numbers live in src/config/spells.ts and
 * src/config/miracles.ts (all first guesses, easy to change).
 */
import { MIRACLE_CONFIG } from '../../config/miracles'
import { SPELL_CONFIG } from '../../config/spells'
import type { StatName } from '../../heroes/stats'
import { distance, hasLineOfSight, type BattleMap } from '../grid'
import { isStructure } from '../board/structures'
import type { BattleUnit } from '../units'

/** Every spell and miracle id, taken from the config files. */
export type SpellId = keyof typeof SPELL_CONFIG | keyof typeof MIRACLE_CONFIG

/** The two kinds of magic: spells (MP, Intelligence) and miracles (Divinity, Faith). */
export type SpellSchool = 'spell' | 'miracle'

export interface SpellInfo {
  name: string
  /** A spell (paid with MP, needs Intelligence to learn) or a miracle (paid with Divinity, needs Faith). */
  school: SpellSchool
  /** What the spell is paid with. */
  pays: 'mp' | 'divinity'
  cost: number
  /**
   * How far away the target can be, in steps. 0 would mean only yourself.
   * For an area spell it's how far away the centre can be; for a line spell, how long the line is.
   */
  range: number
  /**
   * Who or what it's cast on:
   * - 'enemy': one enemy (to hurt), 'ally': someone on your side, yourself included (to heal).
   * - 'area': a tile; it hurts every enemy in the 3 x 3 square around it (see aimedSpells.ts).
   * - 'line': a direction; it shoots straight out and hits the first unit in the way (see aimedSpells.ts).
   * - 'wall': an empty tile; ice rises there and on the tiles beside it (see iceWall.ts).
   * - 'fallen': someone on your side who has fallen (see revive.ts).
   */
  targets: 'enemy' | 'ally' | 'area' | 'line' | 'wall' | 'fallen'
  /** Which number makes it stronger. */
  power: 'spellPower' | 'miraclePower'
  /** What learning it costs at the temple, in copper. */
  price: number
  /** The lowest stats needed to learn it. */
  learnNeeds: Partial<Record<StatName, number>>
  /** The lowest Agility (after armor) needed to cast it in battle. 0 means anyone can. */
  castAgility: number
  /**
   * What it does: hurts ('damage'), gives back HP ('heal'), shields an ally ('barrier', see barrier.ts),
   * lets an ally walk farther ('haste', see haste.ts), raises ice ('wall', see iceWall.ts)
   * brings back a fallen ally ('revive', see revive.ts) or makes the quick-time games
   * easier for an ally ('determination', see determination.ts).
   */
  effect: 'damage' | 'heal' | 'barrier' | 'haste' | 'wall' | 'revive' | 'determination'
}

/** Every spell and miracle, by id (see src/config/spells.ts and miracles.ts). */
export const SPELLS: Record<SpellId, SpellInfo> = { ...SPELL_CONFIG, ...MIRACLE_CONFIG }

/** Every spell and miracle, in the order the shops list them. */
export const SPELL_IDS = Object.keys(SPELLS) as SpellId[]

/** Of the spells someone has learned, the ones their Agility (after armor) lets them cast. */
export const usableSpells = (learned: readonly SpellId[], agility: number): SpellId[] => {
  return learned.filter((spell) => agility >= SPELLS[spell].castAgility)
}

/** True if the text is the id of a real spell. Actions come in as plain data, so the rules check. */
export const isSpellId = (id: string): id is SpellId => {
  return id in SPELLS
}

/** True for spells whose amount comes from power (they hurt or heal), so a staff or holy mace makes them stronger (see castingFocus.ts). */
export const scalesWithPower = (spell: SpellId): boolean => {
  const { effect } = SPELLS[spell]
  return effect === 'damage' || effect === 'heal'
}

/** True for spells aimed at a tile or a direction (Fireball, Lightning Bolt, Ice Wall) instead of at one unit. */
export const isAimed = (spell: SpellId): boolean => {
  const { targets } = SPELLS[spell]
  return targets === 'area' || targets === 'line' || targets === 'wall'
}

/** True if the caster has learned the spell (and can cast it in their gear) and has the MP or Divinity to pay for it. */
export const knowsAndCanPay = (caster: BattleUnit, spell: SpellId): boolean => {
  const info = SPELLS[spell]
  return caster.spells.includes(spell) && caster[info.pays] >= info.cost
}

/** The caster after paying the spell's MP or Divinity (check knowsAndCanPay first). */
export const paidFor = (caster: BattleUnit, spell: SpellId): BattleUnit => {
  const info = SPELLS[spell]
  return { ...caster, [info.pays]: caster[info.pays] - info.cost }
}

/**
 * True if the caster knows the spell, can pay for it, and the target is the
 * right side and in range, with no mountain in the way (spells fly over lakes).
 * A cart or door is never a target: it's not alive, so heals and shields don't work on it.
 * Aimed spells are cast with aimedSpells.ts instead, and Revive is checked with canRevive in revive.ts.
 */
export const canCast = (caster: BattleUnit, spell: SpellId, target: BattleUnit, map: BattleMap): boolean => {
  if (isAimed(spell) || SPELLS[spell].targets === 'fallen') return false
  return (
    knowsAndCanPay(caster, spell) &&
    isRightSide(caster, spell, target) &&
    !isStructure(target) &&
    target.hp > 0 &&
    distance(caster.tile, target.tile) <= SPELLS[spell].range &&
    hasLineOfSight(map, caster.tile, target.tile)
  )
}

/** Heals and shields go on your own side (yourself included); everything else on the other side. */
const isRightSide = (caster: BattleUnit, spell: SpellId, target: BattleUnit): boolean => {
  return SPELLS[spell].targets === 'ally' ? target.side === caster.side : target.side !== caster.side
}
