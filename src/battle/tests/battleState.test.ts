import { describe, expect, it } from 'vitest'
import { addLog, afterHurt, findUnit, isPausedOrOver, livingFighters, livingUnits, LOG_LINES_KEPT, replaceUnit, startingBattle, unitAt, withResult } from '../battleState'
import { structureUnit } from '../board/structures'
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

describe('withResult', () => {
  const leader = { ...mira, mustSurvive: true }
  const ourCaptain = { ...mira, captain: true }
  const theirCaptain = { ...skeleton, id: 'e2', captain: true }
  const down = <T extends { hp: number }>(unit: T): T => ({ ...unit, hp: 0 })

  // Each row: who is in the battle (fallen units have 0 HP) and how it stands.
  // Carts and doors are in board/tests/structures.test.ts.
  it.each([
    { name: 'won once every enemy has fallen', units: [mira, down(skeleton)], result: 'won' },
    { name: 'lost once every adventurer has fallen', units: [down(mira), skeleton], result: 'lost' },
    { name: 'still fighting while both sides stand', units: [mira, skeleton], result: 'fighting' },
    // A unit that must survive (like a quest's leader).
    { name: 'lost as soon as a unit that must survive falls, others still standing', units: [down(leader), bram, skeleton], result: 'lost' },
    { name: 'lost, not won, when they fall in the same blow as the last enemy', units: [down(leader), bram, down(skeleton)], result: 'lost' },
    { name: 'fighting while they stand, whoever else falls', units: [leader, down(bram), skeleton], result: 'fighting' },
    // Captains (boarding battles).
    { name: 'won the moment the enemy captain falls, other enemies standing', units: [ourCaptain, skeleton, down(theirCaptain)], result: 'won' },
    { name: 'lost the moment your captain falls, others standing', units: [down(ourCaptain), bram, skeleton, theirCaptain], result: 'lost' },
    { name: 'fighting while both captains stand', units: [ourCaptain, down(bram), down(skeleton), theirCaptain], result: 'fighting' },
  ])('is $name', ({ units, result }) => {
    expect(withResult(makeTestBattle(units)).result).toBe(result)
  })

  it('counts only adventurers and troops as fighters, not the cart', () => {
    const cart = structureUnit('cart', 'cart', { x: 3, y: 3 })
    expect(livingFighters(makeTestBattle([mira, cart, skeleton])).map((unit) => unit.id)).toEqual(['a1'])
  })
})

describe('afterHurt', () => {
  it('logs a fall only for a unit with no HP left, and sets the result', () => {
    const fallen = { ...skeleton, hp: 0 }
    expect(afterHurt(makeTestBattle([mira, fallen]), fallen)).toMatchObject({ result: 'won', log: ['Skeleton falls.'] })
    expect(afterHurt(makeTestBattle([mira, skeleton]), skeleton).log).toEqual([])
  })

  it('says the battle is lost when a unit that must survive falls', () => {
    const fallen = { ...mira, mustSurvive: true, hp: 0 }
    expect(afterHurt(makeTestBattle([fallen, bram, skeleton]), fallen).log).toEqual(['Mira falls.', 'Mira has fallen. The battle is lost.'])
  })
})

describe('isPausedOrOver', () => {
  it('is false while the fight goes on, and true once it’s won or lost or paused on a parry', () => {
    expect(isPausedOrOver(makeTestBattle([mira, skeleton]))).toBe(false)
    expect(isPausedOrOver(makeTestBattle([mira], { result: 'won' }))).toBe(true)
    expect(isPausedOrOver(makeTestBattle([skeleton], { result: 'lost' }))).toBe(true)
    const parry = { attackerId: 'e1', targetId: 'a1', arrows: ['up' as const], enemiesLeft: [], slow: false, shielded: false }
    expect(isPausedOrOver(makeTestBattle([mira, skeleton], { parry }))).toBe(true)
  })
})

describe('startingBattle', () => {
  const map = { cols: 4, rows: 3, walls: [], lakes: [], forests: [] }
  const supplies = { gunpowder: 1, arrows: 2, reverence: 3, crystals: 4, food: 0, medicine: 0 }

  it('is turn 1 of a fresh fight: nothing logged, no scenes, no ice, no parry waiting', () => {
    const battle = startingBattle({ map, units: [mira, skeleton], start: ['slow'], supplies })
    expect(battle).toEqual({
      map,
      units: [mira, skeleton],
      turn: 1,
      result: 'fighting',
      start: ['slow'],
      enemyPhasesDone: 0,
      parry: null,
      log: [],
      scenes: [],
      nextSceneId: 1,
      ice: [],
      supplies,
    })
  })

  it('copies the start notes, so changing the list passed in later changes nothing', () => {
    const start = ['ambush']
    const battle = startingBattle({ map, units: [], start, supplies })
    start.push('shield')
    expect(battle.start).toEqual(['ambush'])
  })

  it('keeps the troops that stayed back, for a garrison fight', () => {
    const reserveTroops = { rifleman: 1, guard: 0, mortarman: 0, priest: 2, pirate: 0 }
    expect(startingBattle({ map, units: [], start: [], supplies, reserveTroops }).reserveTroops).toEqual(reserveTroops)
  })
})
