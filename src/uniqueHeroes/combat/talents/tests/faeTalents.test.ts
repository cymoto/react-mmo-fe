/**
 * Using a Fae talent (see useFaeTalent.ts, fairydust.ts, blink.ts, ../oneAction.ts): Fairydust on a 3x3
 * area within 4 tiles, Sparkleshield and Fae trick on herself, Blink to a free tile within 15 steps.
 * Each is free and instant, starts its own cooldown, and she can still walk after it but not attack;
 * once she has attacked she can't use one, and only one talent a turn (n).
 */
import { describe, expect, it } from 'vitest'
import { BLINK_RANGE, FAE_TALENTS, FAIRYDUST_RANGE } from '../../../../config/faeTalents'
import { SeededDice } from '../../../../core/random'
import { findUnit } from '../../../../battle/battleState'
import { tileKey, type BattleMap, type Tile } from '../../../../battle/grid'
import { makeTestBattle } from '../../../../battle/tests/testBattle'
import { makeTestUnit } from '../../../../battle/tests/testUnit'
import { moveUnit } from '../../../../battle/turns/playerTurn'
import { startPlayerTurn } from '../../../../battle/turns/newTurn'
import type { BattleUnit } from '../../../../battle/units'
import { fairydustArea, fairydustCenters } from '../fairydust'
import { blinkLandings } from '../blink'
import { canUseTalent, talentAimTiles, useFaeTalent } from '../useFaeTalent'

const dice = () => new SeededDice(3)
const openMap = (changes: Partial<BattleMap> = {}): BattleMap => ({ cols: 20, rows: 12, walls: [], lakes: [], forests: [], ...changes })
const vairess = makeTestUnit({ id: 'v', name: 'Vairess', tile: { x: 5, y: 5 }, moveRange: 4, talents: ['fairydust', 'sparkleshield', 'blink', 'faeTrick'] })
// A friend who hasn't acted, so using a talent doesn't end the turn.
const friend = makeTestUnit({ id: 'a2', name: 'Friend', tile: { x: 0, y: 11 } })
const bandit = (id: string, tile: Tile): BattleUnit => makeTestUnit({ id, name: id, side: 'enemy', tile, hp: 30, maxHp: 30 })
const battleWith = (units: BattleUnit[], map = openMap()) => makeTestBattle(units, { map })
const keys = (tiles: Tile[]) => new Set(tiles.map(tileKey))
const her = (battle: ReturnType<typeof battleWith>) => findUnit(battle, 'v')!

describe('Fairydust', () => {
  it('can be centred on any tile within 4, through anything', () => {
    const centers = keys(fairydustCenters(battleWith([vairess]), vairess))
    expect(centers.has(tileKey({ x: 5 + FAIRYDUST_RANGE, y: 5 }))).toBe(true)
    expect(centers.has(tileKey({ x: 5 + FAIRYDUST_RANGE + 1, y: 5 }))).toBe(false)
    expect(centers.has(tileKey({ x: 7, y: 7 }))).toBe(true)
  })

  it('covers a 3x3 square, cut off at the map’s edge', () => {
    expect(fairydustArea(battleWith([vairess]), { x: 5, y: 5 })).toHaveLength(9)
    expect(fairydustArea(battleWith([vairess]), { x: 0, y: 0 })).toHaveLength(4)
  })

  it('dusts every enemy in the square for 3 turns, and nobody else', () => {
    const inside = bandit('e1', { x: 8, y: 4 })
    const corner = bandit('e2', { x: 9, y: 6 })
    const outside = bandit('e3', { x: 10, y: 5 })
    const ally = makeTestUnit({ id: 'a3', name: 'Ally', tile: { x: 8, y: 5 } })
    const after = useFaeTalent(battleWith([vairess, friend, inside, corner, outside, ally]), 'v', 'fairydust', { x: 8, y: 5 }, dice())
    expect(findUnit(after, 'e1')!.dustedTurns).toBe(FAE_TALENTS.fairydust.durationTurns)
    expect(findUnit(after, 'e2')!.dustedTurns).toBe(FAE_TALENTS.fairydust.durationTurns)
    expect(findUnit(after, 'e3')!.dustedTurns).toBeUndefined()
    expect(findUnit(after, 'a3')!.dustedTurns).toBeUndefined()
    expect(after.log.at(-1)).toContain('Fairydust')
    expect(after.scenes.at(-1)).toMatchObject({ actorId: 'v', results: [{ unitId: 'e1', change: 'dusted' }, { unitId: 'e2', change: 'dusted' }] })
  })

  it('can’t be aimed out of range', () => {
    const battle = battleWith([vairess, friend])
    expect(useFaeTalent(battle, 'v', 'fairydust', { x: 15, y: 5 }, dice())).toBe(battle)
  })
})

describe('Sparkleshield and Fae trick', () => {
  it('Sparkleshield goes on herself for 2 turns', () => {
    const after = useFaeTalent(battleWith([vairess, friend]), 'v', 'sparkleshield', undefined, dice())
    expect(her(after).sparkleTurns).toBe(FAE_TALENTS.sparkleshield.durationTurns)
    expect(after.scenes.at(-1)).toMatchObject({ actorId: 'v', results: [{ unitId: 'v', change: 'sparkle' }] })
  })

  it('Fae trick goes on herself for 10 turns', () => {
    const after = useFaeTalent(battleWith([vairess, friend]), 'v', 'faeTrick', undefined, dice())
    expect(her(after).faeTrickTurns).toBe(FAE_TALENTS.faeTrick.durationTurns)
  })
})

describe('Blink', () => {
  it('lands on any free tile within 15 steps, through mountains and units, onto a mountain, never onto a lake or someone', () => {
    const map = openMap({ walls: [{ x: 6, y: 5 }, { x: 7, y: 5 }], lakes: [{ x: 9, y: 5 }] })
    const landings = keys(blinkLandings(battleWith([vairess, bandit('e1', { x: 10, y: 5 })], map), vairess))
    expect(landings.has(tileKey({ x: 8, y: 5 }))).toBe(true)
    expect(landings.has(tileKey({ x: 7, y: 5 }))).toBe(true)
    expect(landings.has(tileKey({ x: 9, y: 5 }))).toBe(false)
    expect(landings.has(tileKey({ x: 10, y: 5 }))).toBe(false)
    expect(landings.has(tileKey({ x: 5, y: 5 }))).toBe(false)
  })

  it('reaches 15 steps and no further', () => {
    const far = { ...vairess, tile: { x: 0, y: 0 } }
    const landings = keys(blinkLandings(battleWith([far]), far))
    expect(landings.has(tileKey({ x: 15, y: 0 }))).toBe(BLINK_RANGE === 15)
    expect(landings.has(tileKey({ x: 10, y: 5 }))).toBe(true)
    expect(landings.has(tileKey({ x: 11, y: 5 }))).toBe(false)
  })

  it('takes her there, and she can walk the rest of her move afterwards', () => {
    const walked = moveUnit(battleWith([vairess, friend]), 'v', { x: 6, y: 5 })
    const after = useFaeTalent(walked, 'v', 'blink', { x: 15, y: 8 }, dice())
    expect(her(after).tile).toEqual({ x: 15, y: 8 })
    expect(her(after)).toMatchObject({ moved: false, acted: false, movedFrom: null })
    const walkedOn = moveUnit(after, 'v', { x: 15, y: 5 })
    expect(her(walkedOn).tile).toEqual({ x: 15, y: 5 })
    expect(moveUnit(after, 'v', { x: 15, y: 4 })).toBe(after)
  })

  it('needs a landing tile', () => {
    const battle = battleWith([vairess, friend])
    expect(useFaeTalent(battle, 'v', 'blink', undefined, dice())).toBe(battle)
    expect(useFaeTalent(battle, 'v', 'blink', { x: 5, y: 5 }, dice())).toBe(battle)
  })
})

describe('one talent a turn, or an attack, never both (n)', () => {
  it('uses up her talent for the turn: no second talent', () => {
    const after = useFaeTalent(battleWith([vairess, friend]), 'v', 'sparkleshield', undefined, dice())
    expect(her(after).splitTurn?.talentUsed).toBe(true)
    expect(canUseTalent(after, her(after), 'faeTrick')).toBe(false)
    expect(useFaeTalent(after, 'v', 'faeTrick', undefined, dice())).toBe(after)
  })

  it('isn’t allowed once she has attacked this turn', () => {
    const punched = { ...vairess, splitTurn: { shot: false, slashed: false, stepsUsed: 0, attacked: true } }
    const battle = battleWith([punched, friend])
    expect(canUseTalent(battle, punched, 'sparkleshield')).toBe(false)
    expect(useFaeTalent(battle, 'v', 'sparkleshield', undefined, dice())).toBe(battle)
  })

  it('ends her go when she has no walk left', () => {
    const walked = moveUnit(battleWith([vairess, friend]), 'v', { x: 9, y: 5 })
    const after = useFaeTalent(walked, 'v', 'faeTrick', undefined, dice())
    expect(her(after).acted).toBe(true)
  })

  it('is back next turn, with the used talent still cooling down', () => {
    const after = startPlayerTurn(useFaeTalent(battleWith([vairess, friend]), 'v', 'sparkleshield', undefined, dice()))
    expect(her(after).splitTurn).toBeUndefined()
    expect(canUseTalent(after, her(after), 'faeTrick')).toBe(true)
    expect(canUseTalent(after, her(after), 'sparkleshield')).toBe(false)
    expect(her(after).talentWaits?.sparkleshield).toBe(FAE_TALENTS.sparkleshield.cooldownTurns - 1)
  })

  it('wears off her shield and the enemies’ dust a turn at a time', () => {
    const used = useFaeTalent(battleWith([vairess, friend, bandit('e1', { x: 6, y: 5 })]), 'v', 'fairydust', { x: 6, y: 5 }, dice())
    let battle = used
    for (let turn = 2; turn <= FAE_TALENTS.fairydust.durationTurns; turn++) battle = startPlayerTurn(battle)
    expect(findUnit(battle, 'e1')!.dustedTurns).toBe(1)
    expect(findUnit(startPlayerTurn(battle), 'e1')!.dustedTurns).toBeUndefined()
  })
})

describe('who can use them', () => {
  it('an ordinary unit has none', () => {
    const plain = makeTestUnit({ id: 'p', tile: { x: 1, y: 1 } })
    const battle = battleWith([plain, friend])
    expect(canUseTalent(battle, plain, 'blink')).toBe(false)
    expect(useFaeTalent(battle, 'p', 'blink', { x: 2, y: 1 }, dice())).toBe(battle)
  })

  it('the aim tiles are Fairydust’s centres and Blink’s landings, and none for the others', () => {
    const battle = battleWith([vairess])
    expect(talentAimTiles(battle, vairess, 'fairydust')).toEqual(fairydustCenters(battle, vairess))
    expect(talentAimTiles(battle, vairess, 'blink')).toEqual(blinkLandings(battle, vairess))
    expect(talentAimTiles(battle, vairess, 'sparkleshield')).toEqual([])
  })
})
