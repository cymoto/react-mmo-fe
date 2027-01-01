/**
 * Penelope's Bodyguard link (n): who is guarding whom, and when the link breaks.
 * The link is two fields, `guarding` on her and `guardedBy` on the ally (see guardLinks.ts).
 */
import { describe, expect, it } from 'vitest'
import { findUnit, replaceUnit } from '../../../battle/battleState'
import { makeTestBattle } from '../../../battle/tests/testBattle'
import { makeTestUnit } from '../../../battle/tests/testUnit'
import type { BattleUnit } from '../../../battle/units'
import { guardOf, guardPairs, hitTakerOf, takesTheHitLine, takesTheHitLines, withoutGuards } from '../guardLinks'

const penelope = makeTestUnit({ id: 'pen', name: 'Penelope', uniqueHeroId: 'penelope', tile: { x: 2, y: 2 }, guarding: 'bran' })
const bran = makeTestUnit({ id: 'bran', name: 'Bran', tile: { x: 3, y: 2 }, guardedBy: 'pen' })
const linked = () => makeTestBattle([penelope, bran])
const unitIn = (battle: ReturnType<typeof linked>, id: string): BattleUnit => findUnit(battle, id)!

describe('guardOf and hitTakerOf', () => {
  it('finds her guarding the ally beside her, and she takes the hits meant for him', () => {
    const battle = linked()
    expect(guardOf(battle, bran)?.id).toBe('pen')
    expect(hitTakerOf(battle, bran).id).toBe('pen')
  })

  it('nobody guards an unguarded unit, and it takes its own hits', () => {
    const lone = makeTestUnit({ id: 'lone', tile: { x: 6, y: 5 } })
    const battle = makeTestBattle([penelope, bran, lone])
    expect(guardOf(battle, lone)).toBeUndefined()
    expect(hitTakerOf(battle, lone).id).toBe('lone')
    // She isn't guarded herself, so her own hits are hers.
    expect(hitTakerOf(battle, penelope).id).toBe('pen')
  })

  it('reads both units fresh from the battle, so a stale copy of the ally still finds her', () => {
    const battle = linked()
    const stale = { ...bran, guardedBy: undefined }
    expect(hitTakerOf(battle, stale).id).toBe('pen')
  })

  it('a fallen guard passes nothing on', () => {
    const battle = makeTestBattle([{ ...penelope, hp: 0 }, bran])
    expect(guardOf(battle, bran)).toBeUndefined()
    expect(hitTakerOf(battle, bran).id).toBe('bran')
  })
})

describe('the link breaks when either leaves the other side or falls', () => {
  // Either of them walking off (she by walking, Blink, Dash...) breaks both halves.
  it.each([
    ['the ally walks off the tile next to her', { ...bran, tile: { x: 5, y: 2 } }],
    ['she moves away', { ...penelope, tile: { x: 0, y: 0 } }],
  ])('breaks when %s', (_why, moved) => {
    const after = replaceUnit(linked(), moved)
    expect(unitIn(after, 'pen').guarding).toBeUndefined()
    expect(unitIn(after, 'bran').guardedBy).toBeUndefined()
  })

  it('holds when one of them steps to another tile still beside the other', () => {
    const moved = replaceUnit(linked(), { ...bran, tile: { x: 2, y: 3 } })
    expect(guardOf(moved, unitIn(moved, 'bran'))?.id).toBe('pen')
  })

  it.each([
    ['she falls', { ...penelope, hp: 0 }],
    ['the ally falls', { ...bran, hp: 0 }],
  ])('breaks when %s', (_why, fallen) => {
    const after = replaceUnit(linked(), fallen)
    expect(unitIn(after, 'pen').guarding).toBeUndefined()
    expect(unitIn(after, 'bran').guardedBy).toBeUndefined()
  })

  it('a change that keeps them side by side keeps it (losing some HP)', () => {
    const hurt = replaceUnit(linked(), { ...penelope, hp: 5 })
    expect(unitIn(hurt, 'pen').guarding).toBe('bran')
    expect(unitIn(hurt, 'bran').guardedBy).toBe('pen')
  })
})

describe('withoutGuards (the start of your turn)', () => {
  it('drops every link', () => {
    const units = withoutGuards(linked().units)
    expect(units.every((unit) => unit.guarding === undefined && unit.guardedBy === undefined)).toBe(true)
  })

  it('gives back the same unit objects when nobody was guarding', () => {
    const plain = [makeTestUnit()]
    expect(withoutGuards(plain)[0]).toBe(plain[0])
  })
})

describe('guardPairs and the log line', () => {
  it('lists each guard with her ally, for the chain on the board', () => {
    expect(guardPairs(linked()).map(({ guard, ally }) => [guard.id, ally.id])).toEqual([['pen', 'bran']])
  })

  it('says she takes the hit for him', () => {
    expect(takesTheHitLine(penelope, bran)).toBe('Penelope takes the hit for Bran.')
  })

  it('has that line only when the one hit is not the one the hit was meant for', () => {
    expect(takesTheHitLines(penelope, bran)).toEqual(['Penelope takes the hit for Bran.'])
    expect(takesTheHitLines(bran, bran)).toEqual([])
  })
})
