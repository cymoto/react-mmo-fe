/**
 * Upgrading old saves: each save version added something, so an old save is
 * brought up to date one version at a time (1 to 2, 2 to 3, and so on) until
 * it matches SAVE_VERSION (see core/gameState.ts). Only saveFormat.ts uses this.
 *
 * This file only lists the steps and runs them in order. Each step lives in
 * the saveUpgrades/ folder, grouped by the versions it covers (version30.ts
 * holds the upgrade to version 30, versions2to7.ts the first six, and so on).
 *
 * A new save version needs one upgrade function in that folder and one line in UPGRADES.
 *
 * Old saves are plain JSON that may be missing parts or hold odd values, so
 * every upgrade checks a part before changing it and leaves anything it
 * doesn't understand as it was (the checking helpers are in saveData.ts).
 * Never change what an old upgrade does: saves of every version are still
 * out there, and they must keep upgrading the same way.
 */
import { isRecord, type SaveData } from './saveData'
import { upgradeToVersion2, upgradeToVersion3, upgradeToVersion4, upgradeToVersion5, upgradeToVersion6, upgradeToVersion7 } from './saveUpgrades/versions2to7'
import { upgradeToVersion8 } from './saveUpgrades/version8'
import { upgradeToVersion9, upgradeToVersion10, upgradeToVersion11, upgradeToVersion12 } from './saveUpgrades/versions9to12'
import { upgradeToVersion13, upgradeToVersion14 } from './saveUpgrades/versions13and14'
import {
  upgradeToVersion15,
  upgradeToVersion16,
  upgradeToVersion17,
  upgradeToVersion18,
  upgradeToVersion19,
  upgradeToVersion20,
  upgradeToVersion21,
  upgradeToVersion22,
} from './saveUpgrades/versions15to22'
import {
  upgradeToVersion23,
  upgradeToVersion24,
  upgradeToVersion25,
  upgradeToVersion26,
  upgradeToVersion27,
  upgradeToVersion28,
} from './saveUpgrades/versions23to28'
import { upgradeToVersion29 } from './saveUpgrades/version29'
import { upgradeToVersion30 } from './saveUpgrades/version30'
import { upgradeToVersion31 } from './saveUpgrades/version31'
import { upgradeToVersion32 } from './saveUpgrades/version32'
import { upgradeToVersion33 } from './saveUpgrades/version33'

/** One upgrade step: a save of one version in, the same save at the next version out. */
type UpgradeStep = (data: SaveData) => SaveData

/**
 * Each upgrade turns a save of one version into the next. The key is the
 * version it upgrades from, so a new version adds one line here.
 */
const UPGRADES: Record<number, UpgradeStep> = {
  1: upgradeToVersion2,
  2: upgradeToVersion3,
  3: upgradeToVersion4,
  4: upgradeToVersion5,
  5: upgradeToVersion6,
  6: upgradeToVersion7,
  7: upgradeToVersion8,
  8: upgradeToVersion9,
  9: upgradeToVersion10,
  10: upgradeToVersion11,
  11: upgradeToVersion12,
  12: upgradeToVersion13,
  13: upgradeToVersion14,
  14: upgradeToVersion15,
  15: upgradeToVersion16,
  16: upgradeToVersion17,
  17: upgradeToVersion18,
  18: upgradeToVersion19,
  19: upgradeToVersion20,
  20: upgradeToVersion21,
  21: upgradeToVersion22,
  22: upgradeToVersion23,
  23: upgradeToVersion24,
  24: upgradeToVersion25,
  25: upgradeToVersion26,
  26: upgradeToVersion27,
  27: upgradeToVersion28,
  28: upgradeToVersion29,
  29: upgradeToVersion30,
  30: upgradeToVersion31,
  31: upgradeToVersion32,
  32: upgradeToVersion33,
}

/** If the data is an older save, fills in what newer versions added, one version at a time. Anything else passes through. */
export function upgradeOldSave(data: unknown): unknown {
  let upgraded = data
  while (hasUpgradeFrom(upgraded)) {
    upgraded = UPGRADES[upgraded.version](upgraded)
  }
  return upgraded
}

/** True when the data is a save whose version has an upgrade to the next one. */
function hasUpgradeFrom(data: unknown): data is SaveData & { version: number } {
  return isRecord(data) && typeof data.version === 'number' && UPGRADES[data.version] !== undefined
}
