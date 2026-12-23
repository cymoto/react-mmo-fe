/**
 * Save upgrade for version 31: one weapon each (see ../saveUpgrades.ts for
 * how the steps run, one version at a time).
 */
import { eachRecord, eachUnit, isRecord, withBattle, type SaveData } from '../saveData'

/**
 * Version 31 took away the secondary weapon slot: every hero, troop and enemy
 * carries exactly one weapon now. A hero's secondary weapon goes back to the
 * stash (nothing anyone owns is lost), and the slot itself is dropped from
 * heroes and recruits. In any saved battle (the quest's, each garrison fight's,
 * and the last fight's result) units lose the spare weapon they could switch to.
 */
export function upgradeToVersion31(data: SaveData): SaveData {
  const returnedToStash: unknown[] = []
  const adventurers = eachRecord(data.adventurers, (adventurer) => withoutSecondarySlot(adventurer, returnedToStash))
  return {
    ...data,
    version: 31,
    adventurers,
    recruits: eachRecord(data.recruits, (recruit) => withoutSecondarySlot(recruit, returnedToStash)),
    stash: Array.isArray(data.stash) ? [...data.stash, ...returnedToStash] : data.stash,
    activeQuest: withBattle(data.activeQuest, withoutSpareWeapons),
    fights: eachRecord(data.fights, (fight) => withBattle(fight, withoutSpareWeapons)),
    fightResult: withBattle(data.fightResult, withoutSpareWeapons),
  }
}

/** One saved adventurer with no secondary slot. What was in it is pushed onto `returned`, for the stash. */
function withoutSecondarySlot(adventurer: SaveData, returned: unknown[]): SaveData {
  if (!isRecord(adventurer.gear)) return adventurer
  const { secondary, ...gear } = adventurer.gear
  if (typeof secondary === 'string') returned.push(secondary)
  return { ...adventurer, gear }
}

/** The battle with every unit's spare weapon dropped. */
function withoutSpareWeapons(battle: SaveData): SaveData {
  return eachUnit(battle, ({ spareWeapon: _dropped, ...unit }) => unit)
}
