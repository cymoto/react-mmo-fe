/**
 * Upgrading old saves: when a save version adds something, an old save is
 * brought up to date one version at a time (34 to 35, 35 to 36, and so on)
 * until it matches SAVE_VERSION (see core/gameState.ts). Only saveFormat.ts uses this.
 *
 * Version 34 started everyone fresh (every player makes their own character), so
 * there are no steps from before it: a save older than 34 has nothing to upgrade
 * it, stays at its old version, and reads as no save at all.
 *
 * A new save version needs one upgrade function (in a saveUpgrades/ folder, one
 * file per version) and one line in UPGRADES. Old saves are plain JSON that may
 * be missing parts or hold odd values, so an upgrade checks a part before
 * changing it and leaves anything it doesn't understand as it was (the checking
 * helpers are in saveData.ts). Never change what an old upgrade does once it's
 * out: saves of every version are still around, and must keep upgrading the same way.
 */
import { isRecord, type SaveData } from './saveData'
import { upgradeToVersion35 } from './saveUpgrades/upgradeToVersion35'
import { upgradeToVersion36 } from './saveUpgrades/upgradeToVersion36'
import { upgradeToVersion37 } from './saveUpgrades/upgradeToVersion37'
import { upgradeToVersion38 } from './saveUpgrades/upgradeToVersion38'
import { upgradeToVersion39 } from './saveUpgrades/upgradeToVersion39'

/** One upgrade step: a save of one version in, the same save at the next version out. */
type UpgradeStep = (data: SaveData) => SaveData

/**
 * Each upgrade turns a save of one version into the next. The key is the
 * version it upgrades from, so a new version adds one line here (like `34: upgradeToVersion35`).
 */
const UPGRADES: Record<number, UpgradeStep> = {
  // 35: the port town (an empty port).
  34: upgradeToVersion35,
  // 36: ship captains (every port ship starts with none).
  35: upgradeToVersion36,
  // 37: money as a BigInt (the wallet and the away report's copper).
  36: upgradeToVersion37,
  // 38: amulets (an empty amulet slot on every hero, and an empty amulet stash).
  37: upgradeToVersion38,
  // 39: items (an empty bag of items on every hero, an empty item stash, boarding potions as items).
  38: upgradeToVersion39,
}

/** If the data is an older save, fills in what newer versions added, one version at a time. Anything else passes through. */
export const upgradeOldSave = (data: unknown): unknown => {
  let upgraded = data
  while (hasUpgradeFrom(upgraded)) {
    upgraded = UPGRADES[upgraded.version](upgraded)
  }
  return upgraded
}

/** True when the data is a save whose version has an upgrade to the next one. */
const hasUpgradeFrom = (data: unknown): data is SaveData & { version: number } => {
  return isRecord(data) && typeof data.version === 'number' && UPGRADES[data.version] !== undefined
}
