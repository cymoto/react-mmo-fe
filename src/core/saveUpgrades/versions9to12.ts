/**
 * Save upgrades for versions 9 to 12: Charisma taken out, the rifle renamed
 * to the musket, lakes and the mortar (see ../saveUpgrades.ts for how the
 * steps run, one version at a time).
 */
import { eachRecord, eachUnit, isRecord, numberOr, upgradeBattle, withBattleMap, type SaveData } from '../saveData'

/**
 * Version 9 took Charisma out (for now). Every adventurer and recruit loses
 * the stat, and any points that were bought and put into Charisma come back
 * as points to spend somewhere else.
 */
export function upgradeToVersion9(data: SaveData): SaveData {
  return {
    ...data,
    version: 9,
    adventurers: eachRecord(data.adventurers, withoutCharisma),
    recruits: eachRecord(data.recruits, withoutCharisma),
  }
}

/** One saved adventurer with Charisma taken off, and the points they had put into it refunded. */
function withoutCharisma(adventurer: SaveData): SaveData {
  if (!isRecord(adventurer.stats) || !isRecord(adventurer.startingStats)) return adventurer
  const { charisma: charismaNow = 0, ...stats } = adventurer.stats as Record<string, number>
  const { charisma: charismaWhenHired = 0, ...startingStats } = adventurer.startingStats as Record<string, number>
  const refund = Math.max(0, charismaNow - charismaWhenHired)
  const points = numberOr(adventurer.attributePoints, 0)
  return { ...adventurer, stats, startingStats, attributePoints: points + refund }
}

/**
 * Version 10 renamed the rifle to the musket. Its id changes everywhere a
 * save can hold an item: the stash, what each adventurer and recruit wears,
 * and the loot of the last quest.
 */
export function upgradeToVersion10(data: SaveData): SaveData {
  const result = data.questResult
  return {
    ...data,
    version: 10,
    stash: Array.isArray(data.stash) ? data.stash.map(renamedItem) : data.stash,
    adventurers: eachRecord(data.adventurers, withRenamedWeapon),
    recruits: eachRecord(data.recruits, withRenamedWeapon),
    questResult: isRecord(result) ? { ...result, loot: renamedItem(result.loot) } : result,
  }
}

/** "rifle" becomes "musket"; every other item stays as it is. */
function renamedItem(item: unknown): unknown {
  return item === 'rifle' ? 'musket' : item
}

/** One saved adventurer with a rifle in their weapon slot renamed. */
function withRenamedWeapon(adventurer: SaveData): SaveData {
  if (!isRecord(adventurer.gear)) return adventurer
  return { ...adventurer, gear: { ...adventurer.gear, weapon: renamedItem(adventurer.gear.weapon) } }
}

/** Version 11 added lakes to battle maps. A battle under way in an old save has none. */
export function upgradeToVersion11(data: SaveData): SaveData {
  return upgradeBattle(data, 11, (battle) => withBattleMap(battle, (map) => ({ ...map, lakes: [] })))
}

/**
 * Version 12 added the mortar's rules to battle units: the closest they can
 * hit, whether shots arc over mountains, and whether they can dodge. Units in
 * a battle under way get the normal values.
 */
export function upgradeToVersion12(data: SaveData): SaveData {
  return upgradeBattle(data, 12, (battle) => eachUnit(battle, (unit) => ({ ...unit, minAttackRange: 1, arcs: false, noDodge: false })))
}
