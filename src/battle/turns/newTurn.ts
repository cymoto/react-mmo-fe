/**
 * The start of your turn, after the enemies are done. In order:
 * 1. The turn number goes up.
 * 2. Barriers, Haste, Determination and slow wear down by a turn (see barrier.ts, haste.ts, determination.ts and slow.ts),
 *    and so do Vairess's Fairydust, Sparkleshield and Fae trick (see uniqueHeroes/combat/talents/faeStatuses.ts).
 * 3. Every adventurer can walk and act again (the default captain gets his pistol and sword back), and gets some MP back;
 *    Noelani's Dash wait and Vairess's talent cooldowns go down by one (see uniqueHeroes/combat/dashWait.ts and talents/talentWaits.ts).
 * 4. Ice whose time is up melts (see iceWall.ts).
 * 5. The log says "Turn N."
 * 6. Poisoned adventurers and troops lose a little HP (see poison.ts); Penelope still takes it for the ally she guards.
 * 7. Penelope's Bodyguard ends (see uniqueHeroes/combat/guardLinks.ts): she may guard again this turn.
 */
import { addLog, type Battle } from '../battleState'
import { wearDownBarriers } from '../statusEffects/barrier'
import { wearDownHaste } from '../statusEffects/haste'
import { wearDownDetermination } from '../statusEffects/determination'
import { meltIce } from '../magic/iceWall'
import { poisonTick } from '../statusEffects/poison'
import { wearDownSlow } from '../statusEffects/slow'
import { isStructure } from '../board/structures'
import { countDownDashWait } from '../../uniqueHeroes/combat/dashWait'
import { wearDownFaeStatuses } from '../../uniqueHeroes/combat/talents/faeStatuses'
import { countDownTalentWaits } from '../../uniqueHeroes/combat/talents/talentWaits'
import { withoutGuards } from '../../uniqueHeroes/combat/guardLinks'
import type { BattleUnit } from '../units'

/** MP comes back each turn: half the adventurer's resistance (Wisdom), rounded down. */
export const mpRegen = (unit: BattleUnit): number => {
  return Math.floor(unit.resistance / 2)
}

/**
 * A new turn: everyone can move and act again, gets some MP back, Barriers, Haste, Determination and slow
 * wear down by a turn, old ice melts, poison bites, and then Penelope's guard ends.
 */
export const startPlayerTurn = (battle: Battle): Battle => {
  const turn = battle.turn + 1
  const units = wearDownEffects(battle.units).map((unit) => (isReadiedEachTurn(unit) ? readyForNewTurn(unit) : unit))
  const bitten = poisonTick(addLog(meltIce({ ...battle, units, turn }), `Turn ${turn}.`), 'party')
  return { ...bitten, units: withoutGuards(bitten.units) }
}

/** Every unit's turn-counted effects one turn closer to wearing off: Barrier, Haste, Determination, slow and the Fae talents' effects. */
const wearDownEffects = (units: BattleUnit[]): BattleUnit[] => {
  return wearDownFaeStatuses(wearDownSlow(wearDownDetermination(wearDownHaste(wearDownBarriers(units)))))
}

/** True for the units the player moves: adventurers and troops, not the enemies, and not a cart or door (they never act). */
const isReadiedEachTurn = (unit: BattleUnit): boolean => {
  return unit.side === 'party' && !isStructure(unit)
}

/**
 * An adventurer at the start of your turn: can walk and act again, with some MP back (never above their most).
 * The default captain gets his pistol and sword back too (his `splitTurn` is dropped, see boarding/captainTurn.ts).
 */
const readyForNewTurn = (unit: BattleUnit): BattleUnit => {
  // "splitTurn: _used" takes last turn's record out; the rest of the unit is kept as `rest`.
  const { splitTurn: _used, ...rest } = countDownTalentWaits(countDownDashWait(unit))
  return { ...rest, moved: false, acted: false, movedFrom: null, mp: Math.min(unit.maxMp, unit.mp + mpRegen(unit)) }
}
