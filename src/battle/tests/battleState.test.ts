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

describe('withResult with a unit that must survive', () => {
  const leader = { ...mira, mustSurvive: true }

  it('is lost as soon as a unit that must survive falls, even with others still standing', () => {
    expect(withResult(makeTestBattle([{ ...leader, hp: 0 }, bram, skeleton])).result).toBe('lost')
  })

  it('is lost, not won, when they fall in the same blow as the last enemy', () => {
    expect(withResult(makeTestBattle([{ ...leader, hp: 0 }, bram, { ...skeleton, hp: 0 }])).result).toBe('lost')
  })

  it('goes on while they stand, whoever else falls', () => {
    expect(withResult(makeTestBattle([leader, { ...bram, hp: 0 }, skeleton])).result).toBe('fighting')
  })

  it('says the battle is lost when they fall', () => {
    const fallen = { ...leader, hp: 0 }
    expect(afterHurt(makeTestBattle([fallen, bram, skeleton]), fallen).log).toEqual(['Mira falls.', 'Mira has fallen. The battle is lost.'])
  })
})

describe('withResult with captains (boarding battles)', () => {
  const ourCaptain = { ...mira, captain: true }
  const theirCaptain = { ...skeleton, id: 'e2', captain: true }

  it('is won the moment the enemy captain falls, even with other enemies standing', () => {
    expect(withResult(makeTestBattle([ourCaptain, skeleton, { ...theirCaptain, hp: 0 }])).result).toBe('won')
  })

  it('is lost the moment your captain falls, even with others standing', () => {
    expect(withResult(makeTestBattle([{ ...ourCaptain, hp: 0 }, bram, skeleton, theirCaptain])).result).toBe('lost')
  })

  it('goes on while both captains stand', () => {
    expect(withResult(makeTestBattle([ourCaptain, { ...bram, hp: 0 }, { ...skeleton, hp: 0 }, theirCaptain])).result).toBe('fighting')
  })
})

describe('withResult with a cart or doors', () => {
  const cart = structureUnit('cart', 'cart', { x: 3, y: 3 })
  const door = structureUnit('door', 'door-1', { x: 4, y: 3 }, 1)

  it('is lost when only a door is left standing on your side (doors don’t fight)', () => {
    expect(withResult(makeTestBattle([{ ...mira, hp: 0 }, door, skeleton])).result).toBe('lost')
  })

  it('is lost once the convoy’s cart is destroyed, even with troops still standing', () => {
    expect(withResult(makeTestBattle([mira, { ...cart, hp: 0 }, skeleton])).result).toBe('lost')
  })

  it('counts only adventurers and troops as fighters, not the cart', () => {
    expect(livingFighters(makeTestBattle([mira, cart, skeleton])).map((unit) => unit.id)).toEqual(['a1'])
  })

  it('logs a broken door the way doors break', () => {
    const broken = { ...door, hp: 0 }
    expect(afterHurt(makeTestBattle([mira, broken, skeleton]), broken).log).toEqual(['Gate door 1 is broken down.'])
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
  const supplies = { gunpowder: 1, arrows: 2, reverence: 3, crystals: 4 }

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
