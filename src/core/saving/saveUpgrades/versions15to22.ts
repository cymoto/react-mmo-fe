/**
 * Save upgrades for versions 15 to 22: Barrier, stables, fight scenes,
 * secondary weapons, the map's tally, Haste, Ice Wall and forests (see
 * ../saveUpgrades.ts for how the steps run, one version at a time).
 */
import { emptyTally } from '../../../map/worldMap'
import { eachRecord, eachUnit, eachVillage, isRecord, upgradeBattle, withBattleMap, type SaveData } from '../saveData'

/** Version 15 added the Barrier miracle. In a battle under way, nobody has a Barrier up yet. */
export function upgradeToVersion15(data: SaveData): SaveData {
  return upgradeBattle(data, 15, (battle) => eachUnit(battle, (unit) => ({ ...unit, barrierTurns: 0 })))
}

/** Version 16 added the stable. Every village starts with none. */
export function upgradeToVersion16(data: SaveData): SaveData {
  const map = eachVillage(data.map, (village) =>
    isRecord(village.buildings) ? { ...village, buildings: { ...village.buildings, stable: 0 } } : village,
  )
  return { ...data, version: 16, map }
}

/** Version 17 added fight scenes. A battle under way starts with none. */
export function upgradeToVersion17(data: SaveData): SaveData {
  return upgradeBattle(data, 17, (battle) => ({ ...battle, scenes: [], nextSceneId: 1 }))
}

/** Version 18 changed fight scenes to show spells and abilities too. A battle under way drops the old ones (they were already shown). */
export function upgradeToVersion18(data: SaveData): SaveData {
  return upgradeBattle(data, 18, (battle) => ({ ...battle, scenes: [] }))
}

/**
 * Version 19 made the secondary slot take only secondary weapons (like the parrying knife).
 * A main weapon an adventurer carried as their secondary goes back to the stash.
 */
export function upgradeToVersion19(data: SaveData): SaveData {
  const returnedToStash: unknown[] = []
  const adventurers = eachRecord(data.adventurers, (adventurer) => withOnlySecondaryWeaponCarried(adventurer, returnedToStash))
  const stash = Array.isArray(data.stash) ? [...data.stash, ...returnedToStash] : data.stash
  return { ...data, version: 19, adventurers, stash }
}

/** One saved adventurer with anything but a secondary weapon taken out of their secondary slot and pushed onto `returned`. */
function withOnlySecondaryWeaponCarried(adventurer: SaveData, returned: unknown[]): SaveData {
  if (!isRecord(adventurer.gear)) return adventurer
  const carried = adventurer.gear.secondary
  if (typeof carried !== 'string' || isSecondaryWeapon(carried)) return adventurer
  returned.push(carried)
  return { ...adventurer, gear: { ...adventurer.gear, secondary: null } }
}

/**
 * The weapons that went in the secondary slot in version 19. Written out here (not
 * taken from the config, where they're plain weapons now) so this upgrade never changes.
 */
const VERSION_19_SECONDARY_WEAPONS = ['parrying-knife', 'throwing-knives', 'hand-crossbow']

/** True for the id of a weapon that belonged in the secondary slot. */
function isSecondaryWeapon(id: string): boolean {
  return VERSION_19_SECONDARY_WEAPONS.includes(id)
}

/** Version 20: the map starts counting convoys and raids, and an old-style away notice (copper only) is dropped. */
export function upgradeToVersion20(data: SaveData): SaveData {
  const map = isRecord(data.map) ? { ...data.map, tally: emptyTally() } : data.map
  return { ...data, version: 20, map, awayEarnings: null }
}

/** Version 21 added the Haste and Ice Wall spells. In a battle under way, nobody is hasted and there's no ice. */
export function upgradeToVersion21(data: SaveData): SaveData {
  return upgradeBattle(data, 21, (battle) => ({ ...eachUnit(battle, (unit) => ({ ...unit, hasteTurns: 0 })), ice: [] }))
}

/** Version 22 added forests to battle maps. A battle under way in an old save has none. */
export function upgradeToVersion22(data: SaveData): SaveData {
  return upgradeBattle(data, 22, (battle) => withBattleMap(battle, (map) => ({ ...map, forests: [] })))
}
