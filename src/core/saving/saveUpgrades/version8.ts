/**
 * Save upgrade for version 8: learned spells, armor weights and parrying
 * (see ../saveUpgrades.ts for how the steps run, one version at a time).
 */
import { isGearId, meetsNeeds } from '../../../gear/gear'
import type { Adventurer } from '../../../heroes/adventurers'
import { eachRecord, eachUnit, isRecord, withBattle, type SaveData } from '../saveData'

/**
 * Version 8 added learned spells, armor weights and parrying.
 * - Spells used to come free (Firebolt from Intelligence 3, a miracle from a
 *   deity), so each adventurer learns what they could already cast.
 * - Gear whose new needs they don't meet (leather armor now needs Strength) goes back to the stash.
 * - A battle under way gets no parry waiting, and its units learn the new
 *   fields; the old Sunlight becomes Heal, and Moonbeam is gone.
 */
export function upgradeToVersion8(data: SaveData): SaveData {
  // Gear taken off below is added to this copy of the stash.
  const stash: unknown[] = Array.isArray(data.stash) ? [...data.stash] : []
  const adventurers = eachRecord(data.adventurers, (adventurer) => withLearnedSpells(adventurer, stash, true))
  // Recruits never cast anything, so they arrive knowing nothing.
  const recruits = eachRecord(data.recruits, (adventurer) => withLearnedSpells(adventurer, stash, false))
  return { ...data, version: 8, adventurers, recruits, stash, activeQuest: withVersion8Battle(data.activeQuest) }
}

/**
 * One saved adventurer with their learned spells (what they could cast, if
 * `keepCasting`, or none), and with gear they can't use any more taken off
 * and pushed onto `stash`.
 */
function withLearnedSpells(adventurer: SaveData, stash: unknown[], keepCasting: boolean): SaveData {
  if (!isRecord(adventurer.stats) || !isRecord(adventurer.gear)) return adventurer
  const spells = keepCasting ? spellsTheyCouldCast(adventurer) : []
  const withSpells = { ...adventurer, spells } as unknown as Adventurer
  return { ...withSpells, gear: gearTheyCanStillUse(withSpells, stash) }
}

/** The adventurer's gear with any weapon or armor whose needs they no longer meet moved onto `stash`. */
function gearTheyCanStillUse(adventurer: Adventurer, stash: unknown[]): Adventurer['gear'] {
  const gear = { ...adventurer.gear }
  for (const slot of ['weapon', 'armor'] as const) {
    const item = gear[slot]
    if (item && isGearId(item) && !meetsNeeds(adventurer, item)) {
      stash.push(item)
      gear[slot] = null
    }
  }
  return gear
}

/** What a version 7 adventurer could cast: Firebolt with Intelligence 3, and a miracle (now Heal) with a deity. */
function spellsTheyCouldCast(adventurer: SaveData): string[] {
  const stats = adventurer.stats as Record<string, number>
  const spells: string[] = []
  if (stats.intelligence >= 3) spells.push('firebolt')
  if (adventurer.deity) spells.push('heal')
  return spells
}

/** A battle under way in a version 7 save: no parry waiting, and units with the new fields. */
function withVersion8Battle(quest: unknown): unknown {
  return withBattle(quest, (battle) => {
    // A battle with no list of units is left exactly as it was (it gets no parry field either).
    if (!Array.isArray(battle.units)) return battle
    return { ...eachUnit(battle, withVersion8UnitFields), parry: null }
  })
}

/** One battle unit with its spells renamed, and the new parry and musket rules switched off. */
function withVersion8UnitFields(unit: SaveData): SaveData {
  return {
    ...unit,
    spells: Array.isArray(unit.spells) ? renamedSpells(unit.spells) : [],
    canParry: false,
    cantMoveAndShoot: false,
  }
}

/** Sunlight is now Heal, and Moonbeam is gone. */
function renamedSpells(spells: unknown[]): unknown[] {
  return spells.map((spell) => (spell === 'sunlight' ? 'heal' : spell)).filter((spell) => spell !== 'moonbeam')
}
