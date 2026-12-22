import { describe, expect, it } from 'vitest'
import { addLog, afterHurt, findUnit, livingUnits, LOG_LINES_KEPT, replaceUnit, unitAt, withResult } from '../battleState'
import { makeTestBattle } from './testBattle'
import { makeTestUnit } from './testUnit'

const mira = makeTestUnit({ id: 'a1', name: 'Mira', tile: { x: 0, y: 0 } })
const bram = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 1, y: 0 } })
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', tile: { x: 5, y: 5 } })

describe('findUnit and replaceUnit', () => {
  it('finds a unit by id, standing or fallen, and undefined for an unknown id', () => {
    const battle = makeTestBattle([mira, { ...skeleton, hp: 0 }])
    expect(findUnit(battle, 'e1')!.hp).toBe(0)
    expect(findUnit(battle, 'nobody')).toBeUndefined()
  })

  it('swaps in a changed copy by id and leaves the battle passed in as it was', () => {
    const battle = makeTestBattle([mira, bram])
    const changed = replaceUnit(battle, { ...mira, hp: 3 })
    expect(findUnit(changed, 'a1')!.hp).toBe(3)
    expect(findUnit(changed, 'a2')).toBe(bram)
    expect(findUnit(battle, 'a1')!.hp).toBe(20)
  })
})

describe('livingUnits and unitAt', () => {
  const battle = makeTestBattle([mira, { ...bram, hp: 0 }, skeleton])

  it('lists only the standing units of one side', () => {
    expect(livingUnits(battle, 'party').map((unit) => unit.id)).toEqual(['a1'])
    expect(livingUnits(battle, 'enemy').map((unit) => unit.id)).toEqual(['e1'])
  })

  it('finds who stands on a tile, but a fallen unit takes up no tile', () => {
    expect(unitAt(battle, { x: 0, y: 0 })!.id).toBe('a1')
    expect(unitAt(battle, { x: 1, y: 0 })).toBeUndefined()
    expect(unitAt(battle, { x: 3, y: 3 })).toBeUndefined()
  })
})

describe('addLog', () => {
  it('adds lines to the end of the log', () => {
    const battle = addLog(makeTestBattle([], { log: ['one'] }), 'two', 'three')
    expect(battle.log).toEqual(['one', 'two', 'three'])
  })

  it('keeps only the newest lines, so the save stays small', () => {
    const lines = Array.from({ length: LOG_LINES_KEPT + 5 }, (_, index) => `line ${index}`)
    const battle = addLog(makeTestBattle([]), ...lines)
    expect(battle.log).toHaveLength(LOG_LINES_KEPT)
    expect(battle.log[0]).toBe('line 5')
    expect(battle.log.at(-1)).toBe(`line ${LOG_LINES_KEPT + 4}`)
  })
})

describe('withResult and afterHurt', () => {
  it('is won once every enemy has fallen, lost once every adventurer has, and still fighting otherwise', () => {
    expect(withResult(makeTestBattle([mira, { ...skeleton, hp: 0 }])).result).toBe('won')
    expect(withResult(makeTestBattle([{ ...mira, hp: 0 }, skeleton])).result).toBe('lost')
    expect(withResult(makeTestBattle([mira, skeleton])).result).toBe('fighting')
  })

  it('logs a fall only for a unit with no HP left', () => {
    const fallen = { ...skeleton, hp: 0 }
    const battle = makeTestBattle([mira, fallen])
    expect(afterHurt(battle, fallen)).toMatchObject({ result: 'won', log: ['Skeleton falls.'] })
    const standing = makeTestBattle([mira, skeleton])
    expect(afterHurt(standing, skeleton).log).toEqual([])
  })
})
