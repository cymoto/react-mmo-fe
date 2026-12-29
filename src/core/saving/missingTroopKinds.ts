/**
 * Filling in troop kinds a save doesn't know about yet.
 *
 * A save holds "how many of each kind of troop" in several places (a village's
 * troops and escort, a convoy's troops, a fight's troops and its battle's
 * reserves, the last fight's losses). When a new kind of troop is added (like
 * the pirate mercenary), a save written before it has no number for that kind,
 * and adding a missing number gives NaN ("not a number"), which would break
 * every sum after it. A missing kind just means none of them, so this fills
 * each count in with 0 for every kind it's missing.
 *
 * It runs on every save as it's read (see saveFormat.ts), after any version
 * upgrades, so a new troop kind needs no new save version. Counts that are
 * already there are kept exactly, and anything that isn't a plain object is
 * left as it was (the save's shape is checked afterwards).
 */
import { noTroops } from '../../config/troops'
import { eachRecord, isRecord, type SaveData } from './saveData'

/** The save with every troop count it holds given every kind of troop (missing kinds as 0). Anything else passes through. */
export const withEveryTroopKind = (data: unknown): unknown => {
  if (!isRecord(data)) return data
  return {
    ...data,
    map: withMapCounts(data.map),
    fights: eachRecord(data.fights, withFightCounts),
    fightResult: isRecord(data.fightResult) ? withResultCounts(data.fightResult) : data.fightResult,
  }
}

/** One troop count with 0 for each kind it's missing, or what was there if it isn't a count at all. */
const fullCount = (count: unknown): unknown => {
  return isRecord(count) ? { ...noTroops(), ...count } : count
}

/** The world map's villages (troops at home, escort) and convoys (troops riding with them). */
const withMapCounts = (map: unknown): unknown => {
  if (!isRecord(map)) return map
  return {
    ...map,
    villages: eachRecord(map.villages, (village) => ({ ...village, troops: fullCount(village.troops), escort: fullCount(village.escort) })),
    convoys: eachRecord(map.convoys, (convoy) => ({ ...convoy, troops: fullCount(convoy.troops) })),
  }
}

/** A fight waiting in the Mail: its troops, and its battle's reserves if it has started. */
const withFightCounts = (fight: SaveData): SaveData => {
  return { ...fight, troops: fullCount(fight.troops), battle: withBattleReserves(fight.battle) }
}

/** The last fight's result: the troops lost for good, and the battle's reserves. */
const withResultCounts = (result: SaveData): SaveData => {
  return { ...result, troopsLost: fullCount(result.troopsLost), battle: withBattleReserves(result.battle) }
}

/** A battle's troops held back in reserve (only fights have them; other battles leave the field out, and so does this). */
const withBattleReserves = (battle: unknown): unknown => {
  if (!isRecord(battle) || battle.reserveTroops === undefined) return battle
  return { ...battle, reserveTroops: fullCount(battle.reserveTroops) }
}
