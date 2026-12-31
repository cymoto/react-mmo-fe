/**
 * The one-action rule played through the real commands (n): "she can only attack or spell in a turn,
 * not both, only 1 spell". A punch (lunge.ts) blocks every Fae talent, and a talent (useFaeTalent.ts)
 * blocks the punch and any other talent, until your next turn. Both go through the one rule in
 * oneAction.ts, and the talents menu says why its lines are greyed out.
 */
import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { findUnit, type Battle } from '../../../battle/battleState'
import type { BattleMap } from '../../../battle/grid'
import { makeTestBattle } from '../../../battle/tests/testBattle'
import { makeTestUnit } from '../../../battle/tests/testUnit'
import { attackUnit } from '../../../battle/turns/playerTurn'
import { startPlayerTurn } from '../../../battle/turns/newTurn'
import { canPunch, punchAt } from '../lunge'
import { canUseTalent, useFaeTalent } from '../talents/useFaeTalent'
import { hasActionLeft } from '../oneAction'
import { subItems } from '../../../ui/battle/controls/actionPopup'

const dice = () => new SeededDice(3)
const openMap: BattleMap = { cols: 12, rows: 9, walls: [], lakes: [], forests: [] }
const vairess = makeTestUnit({
  id: 'vairess',
  name: 'Vairess',
  uniqueHeroId: 'vairess',
  tile: { x: 0, y: 4 },
  moveRange: 4,
  talents: ['fairydust', 'sparkleshield', 'blink', 'faeTrick'],
})
// A friend who hasn't acted, so her action doesn't end the turn.
const friend = makeTestUnit({ id: 'a2', name: 'Friend', tile: { x: 11, y: 8 } })
const bandit = makeTestUnit({ id: 'e', name: 'Bandit', side: 'enemy', tile: { x: 1, y: 4 }, hp: 60, maxHp: 60, noDodge: true, agility: 0 })
const start = (): Battle => makeTestBattle([vairess, friend, bandit], { map: openMap })
const her = (battle: Battle) => findUnit(battle, 'vairess')!
const talentNote = (battle: Battle) => subItems(battle, her(battle), 'talent')[0].note

describe('punch first, then no talent', () => {
  it('a punch uses up her action: every talent is refused and greyed out', () => {
    const punched = attackUnit(start(), 'vairess', 'e', dice())
    expect(her(punched).splitTurn?.attacked).toBe(true)
    expect(hasActionLeft(her(punched))).toBe(false)
    expect(canUseTalent(punched, her(punched), 'sparkleshield')).toBe(false)
    expect(useFaeTalent(punched, 'vairess', 'sparkleshield', undefined, dice())).toBe(punched)
    expect(talentNote(punched)).toBe('Already attacked this turn')
  })
})

describe('talent first, then no punch and no second talent', () => {
  it('a talent uses up her action: the punch and other talents are refused, and she can still walk', () => {
    const used = useFaeTalent(start(), 'vairess', 'sparkleshield', undefined, dice())
    expect(her(used).splitTurn?.talentUsed).toBe(true)
    expect(her(used).acted).toBe(false)
    expect(canPunch(used, her(used), findUnit(used, 'e')!)).toBe(false)
    expect(punchAt(used, 'vairess', 'e', dice())).toBe(used)
    expect(attackUnit(used, 'vairess', 'e', dice())).toBe(used)
    expect(useFaeTalent(used, 'vairess', 'faeTrick', undefined, dice())).toBe(used)
    expect(talentNote(used)).toBe('One talent a turn')
  })

  it('gives her action back on your next turn', () => {
    const next = startPlayerTurn(useFaeTalent(start(), 'vairess', 'sparkleshield', undefined, dice()))
    expect(hasActionLeft(her(next))).toBe(true)
    expect(canPunch(next, her(next), findUnit(next, 'e')!)).toBe(true)
  })
})
