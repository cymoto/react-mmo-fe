/**
 * Save upgrade for version 29: the sword and shield became a lance and
 * shield (see ../saveUpgrades.ts for how the steps run, one version at a time).
 */
import { eachRecord, eachUnit, isRecord, upgradeBattle, type SaveData } from '../saveData'

/** The old and new id of the parry weapon. Written out here (not taken from the config) so this upgrade never changes. */
const OLD_PARRY_WEAPON = 'sword-and-shield'
const NEW_PARRY_WEAPON = 'lance-and-shield'

/**
 * Version 29 swapped the sword and shield for a lance and shield (same
 * numbers, still the parry weapon). Every copy of the old one turns into the
 * new one: in the stash, in heroes' and recruits' gear slots, in the hands of
 * units in a battle under way (and their spare weapon), and as the last quest's loot.
 */
export function upgradeToVersion29(data: SaveData): SaveData {
  const renamed = upgradeBattle(data, 29, (battle) => eachUnit(battle, withLanceInHand))
  return {
    ...renamed,
    stash: Array.isArray(data.stash) ? data.stash.map(renamedWeapon) : data.stash,
    adventurers: eachRecord(data.adventurers, withLanceInGear),
    recruits: eachRecord(data.recruits, withLanceInGear),
    questResult: isRecord(data.questResult) ? { ...data.questResult, loot: renamedWeapon(data.questResult.loot) } : data.questResult,
  }
}

/** The new id for the old sword and shield; any other value stays as it is. */
function renamedWeapon(id: unknown): unknown {
  return id === OLD_PARRY_WEAPON ? NEW_PARRY_WEAPON : id
}

/** One saved adventurer with the old weapon renamed in every gear slot (weapon, armor, secondary). */
function withLanceInGear(adventurer: SaveData): SaveData {
  if (!isRecord(adventurer.gear)) return adventurer
  const gear = Object.fromEntries(Object.entries(adventurer.gear).map(([slot, id]) => [slot, renamedWeapon(id)]))
  return { ...adventurer, gear }
}

/** One battle unit with the old weapon renamed in its hand and in its spare weapon. */
function withLanceInHand(unit: SaveData): SaveData {
  const spareWeapon = isRecord(unit.spareWeapon) ? { ...unit.spareWeapon, weapon: renamedWeapon(unit.spareWeapon.weapon) } : unit.spareWeapon
  return { ...unit, weapon: renamedWeapon(unit.weapon), spareWeapon }
}
