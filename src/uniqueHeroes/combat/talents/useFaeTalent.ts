/**
 * Using one of Vairess's Fae talents (n, 2026-12-31): the `useFaeTalent` battle action. They cost
 * nothing (no MP or crystals) and are instant (no casting game); each only has a cooldown
 * (talentWaits.ts). Fairydust and Blink are aimed at a tile (fairydust.ts, blink.ts); Sparkleshield
 * and Fae trick go on herself (faeStatuses.ts). Each turn she either attacks or uses one talent,
 * never both, and only one talent (the one rule in ../oneAction.ts); she can walk after it, and
 * ../heroTurn.ts ends her go when she has nothing left (afterHeroAction(..., 'talent')).
 *
 * Like every command, it checks that it's allowed; if it isn't, the same battle comes back.
 * Pure: no React, no timers.
 */
import { FAE_TALENTS, type FaeTalentId } from '../../../config/faeTalents'
import type { SeededDice } from '../../../core/random'
import { addLog, replaceUnit, type Battle } from '../../../battle/battleState'
import { sameTile, type Tile } from '../../../battle/grid'
import { withFacingToward } from '../../../battle/board/facing'
import { readyAdventurer } from '../../../battle/turns/actingUnit'
import { endTurnIfEveryoneActed } from '../../../battle/turns/endTurn'
import { withChangesScene, type SceneResult } from '../../../battle/scenes/scenes'
import type { BattleUnit } from '../../../battle/units'
import { dustEnemies, enemiesInDust, fairydustCenters } from './fairydust'
import { blinkLandings } from './blink'
import { faeTricked, sparkleshielded } from './faeStatuses'
import { isTalentReady, startTalentWait } from './talentWaits'
import { hasActionLeft } from '../oneAction'
import { afterHeroAction } from '../heroTurn'
import { talentAction, talentLogLine } from './talentText'

/** True for one of the Fae talents' ids (an action's talent comes from outside the rules, so it's checked). */
export const isFaeTalentId = (id: unknown): id is FaeTalentId => {
  return typeof id === 'string' && Object.hasOwn(FAE_TALENTS, id)
}

/** True for a talent aimed at a tile (Fairydust, Blink); the others go on herself. */
export const isAimedTalent = (talent: FaeTalentId): boolean => {
  return talent === 'fairydust' || talent === 'blink'
}

/** The tiles an aimed talent can be aimed at from where she stands (none for a talent she uses on herself). */
export const talentAimTiles = (battle: Battle, unit: BattleUnit, talent: FaeTalentId): Tile[] => {
  if (talent === 'fairydust') return fairydustCenters(battle, unit)
  if (talent === 'blink') return blinkLandings(battle, unit)
  return []
}

/** True if the unit can use the talent now: she has it, it's off cooldown, she hasn't attacked or used one this turn, and (if aimed) there's somewhere to aim it. */
export const canUseTalent = (battle: Battle, unit: BattleUnit, talent: FaeTalentId): boolean => {
  if (!isTalentReady(unit, talent) || !hasActionLeft(unit)) return false
  return !isAimedTalent(talent) || talentAimTiles(battle, unit, talent).length > 0
}

/**
 * The unit uses the talent (`target` is the tile for Fairydust or Blink; left out for the others).
 * It starts the talent's cooldown, is written in the log with a fight scene, and she stays ready to walk on.
 */
export const useFaeTalent = (battle: Battle, unitId: string, talent: FaeTalentId, target: Tile | undefined, dice: SeededDice): Battle => {
  const unit = readyAdventurer(battle, unitId)
  if (!unit || !canUseTalent(battle, unit, talent) || !isAimedRight(battle, unit, talent, target)) return battle
  const used = replaceUnit(battle, afterHeroAction(battle, startTalentWait(unit, talent), 'talent'))
  const after = talentEffect(used, unitId, talent, target)
  const logged = addLog(after, talentLogLine(unit, talent, caughtNames(battle, talent, target)))
  return endTurnIfEveryoneActed(withChangesScene(battle, logged, unitId, talentAction(talent), sceneResults(battle, unitId, talent, target)), dice)
}

/** True when an aimed talent has a tile it can go to, and a talent on herself has none. */
const isAimedRight = (battle: Battle, unit: BattleUnit, talent: FaeTalentId, target: Tile | undefined): boolean => {
  if (!isAimedTalent(talent)) return target === undefined
  return target !== undefined && talentAimTiles(battle, unit, talent).some((tile) => sameTile(tile, target))
}

/** What the talent does to the battle: dust the enemies, raise her shield or trick, or move her. */
const talentEffect = (battle: Battle, unitId: string, talent: FaeTalentId, target: Tile | undefined): Battle => {
  const unit = battle.units.find((one) => one.id === unitId)!
  switch (talent) {
    case 'fairydust':
      return dustEnemies(battle, target!)
    case 'sparkleshield':
      return replaceUnit(battle, sparkleshielded(unit))
    case 'faeTrick':
      return replaceUnit(battle, faeTricked(unit))
    case 'blink':
      // She turns the way she blinked, and is there.
      return replaceUnit(battle, { ...withFacingToward(unit, target!), tile: { x: target!.x, y: target!.y } })
  }
}

/** The names of the enemies Fairydust caught (none for the other talents), for the log. */
const caughtNames = (battle: Battle, talent: FaeTalentId, target: Tile | undefined): string[] => {
  return talent === 'fairydust' && target ? enemiesInDust(battle, target).map((enemy) => enemy.name) : []
}

/** What the fight card shows: every enemy Fairydust caught, or herself for the others. */
const sceneResults = (battle: Battle, unitId: string, talent: FaeTalentId, target: Tile | undefined): SceneResult[] => {
  if (talent === 'fairydust') return target ? enemiesInDust(battle, target).map((enemy) => ({ unitId: enemy.id, change: 'dusted', amount: 0 })) : []
  const change = talent === 'sparkleshield' ? 'sparkle' : talent
  return [{ unitId, change, amount: 0 }]
}
