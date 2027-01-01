/**
 * Vairess's Fae talents on the battle screen: the "Fae talents ▸" line and its submenu (one line per
 * talent, greyed with "ready in N turns" while it cools down), where Fairydust and Blink can be aimed
 * (tinted and aimable, Fairydust's 3x3 square under the cursor), a click on an aimed tile, the arrow
 * keys while aiming, and the command sent.
 */
import { describe, expect, it } from 'vitest'
import { BLINK_RANGE, FAIRYDUST_RANGE } from '../../../../config/faeTalents'
import { tileKey } from '../../../../battle/grid'
import { mainItems, subItems } from '../actionPopup'
import { aimingInfo } from '../aimingInfo'
import { hasAnyUse, isFriendlyMove, rangeTiles, targetIds } from '../battleTargets'
import { decideClick } from '../clickDecision'
import { hoverAfterDirection, startTargeting } from '../keyboardTargeting'
import { talentCommand } from '../battleActions'
import { isSpellMove, type Mode } from '../battleModes'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'
import { resultText, statusLine } from '../../battleText'

const vairess = testUnit({ id: 'v', name: 'Vairess', tile: { x: 2, y: 2 }, talents: ['fairydust', 'sparkleshield', 'blink', 'faeTrick'] })
const bandit = testEnemy({ tile: { x: 4, y: 2 } })
const battle = testBattle([vairess, bandit])
const ids = (items: { id: string }[]) => items.map((item) => item.id)

describe('her Fae talents menu', () => {
  it('has a "Fae talents" line that opens the talents submenu', () => {
    const line = mainItems(battle, vairess).find((item) => item.id === 'talent')
    expect(line).toMatchObject({ label: 'Fae talents ▸', enabled: true, choice: { kind: 'open', submenu: 'talent' } })
  })

  it('gives an ordinary hero no Fae talents line', () => {
    expect(ids(mainItems(battle, testUnit()))).not.toContain('talent')
  })

  it('lists every talent: the aimed ones pick a tile, the others are used at once', () => {
    const lines = subItems(battle, vairess, 'talent')
    expect(ids(lines)).toEqual(['fairydust', 'sparkleshield', 'blink', 'faeTrick'])
    expect(lines.map((line) => line.label)).toEqual(['Fairydust', 'Sparkleshield', 'Blink', 'Fae trick'])
    expect(lines[0].choice).toEqual({ kind: 'move', move: 'fairydust' })
    expect(lines[1].choice).toEqual({ kind: 'talent', talent: 'sparkleshield' })
    expect(lines.every((line) => line.enabled)).toBe(true)
  })

  it('greys out a cooling talent, saying when it is back', () => {
    const cooling = { ...vairess, talentWaits: { blink: 3, faeTrick: 1 } }
    const lines = subItems(testBattle([cooling, bandit]), cooling, 'talent')
    expect(lines[2]).toMatchObject({ label: 'Blink (ready in 3 turns)', enabled: false })
    expect(lines[3]).toMatchObject({ label: 'Fae trick (ready next turn)', enabled: false })
    expect(lines[0].enabled).toBe(true)
  })

  it('greys them all out once she has used one, or attacked, this turn', () => {
    const used = { ...vairess, splitTurn: { shot: false, slashed: false, stepsUsed: 0, talentUsed: true } }
    expect(subItems(testBattle([used, bandit]), used, 'talent').some((line) => line.enabled)).toBe(false)
    expect(subItems(testBattle([used, bandit]), used, 'talent')[0].note).toBe('One talent a turn')
    const punched = { ...vairess, splitTurn: { shot: false, slashed: false, stepsUsed: 0, attacked: true } }
    expect(subItems(testBattle([punched, bandit]), punched, 'talent')[1].note).toBe('Already attacked this turn')
  })
})

describe('aiming Fairydust and Blink', () => {
  it('are not spells, and tint where they can go (Blink green, Fairydust red)', () => {
    expect(isSpellMove('fairydust')).toBe(false)
    expect(isSpellMove('blink')).toBe(false)
    expect(rangeTiles(battle, vairess, 'fairydust').has(tileKey(vairess.tile))).toBe(true)
    expect(rangeTiles(battle, vairess, 'fairydust').has(tileKey({ x: 2 + FAIRYDUST_RANGE + 1, y: 2 }))).toBe(false)
    expect(rangeTiles(battle, vairess, 'blink').has(tileKey(vairess.tile))).toBe(false)
    expect(isFriendlyMove('blink')).toBe(true)
    expect(isFriendlyMove('fairydust')).toBe(false)
    expect(hasAnyUse(battle, vairess, 'blink')).toBe(true)
    expect(targetIds(battle, { kind: 'targeting', unit: 'v', move: 'fairydust' }, vairess).size).toBe(0)
  })

  it('shows Fairydust’s 3x3 square under the cursor', () => {
    const mode: Mode = { kind: 'targeting', unit: 'v', move: 'fairydust', hover: { x: 4, y: 2 } }
    const aiming = aimingInfo(battle, mode, vairess)
    expect(aiming.aimable.has(tileKey({ x: 4, y: 2 }))).toBe(true)
    expect(aiming.aimHits.size).toBe(9)
    expect(aiming.aimHits.has(tileKey({ x: 5, y: 3 }))).toBe(true)
  })

  it('marks the one tile Blink would land on', () => {
    const mode: Mode = { kind: 'targeting', unit: 'v', move: 'blink', hover: { x: 6, y: 5 } }
    expect([...aimingInfo(battle, mode, vairess).aimHits]).toEqual([tileKey({ x: 6, y: 5 })])
  })

  it('a click on a tile uses the talent there', () => {
    const mode: Mode = { kind: 'targeting', unit: 'v', move: 'blink' }
    const click = decideClick({ battle, mode, selected: vairess, reachable: new Map(), targets: new Set(), aiming: null }, { x: 6, y: 5 })
    expect(click).toEqual({ kind: 'talent', unit: vairess, talent: 'blink', tile: { x: 6, y: 5 } })
  })

  it('the arrow keys move a ground cursor that starts on her, within the talent’s range', () => {
    const mode = startTargeting(battle, vairess, 'blink')
    expect(mode.hover).toEqual(vairess.tile)
    expect(hoverAfterDirection(battle, mode, vairess, new Map(), 'right')).toEqual({ x: 3, y: 2 })
    const far = { ...mode, hover: { x: 2 + Math.min(BLINK_RANGE, 5), y: 2 } }
    expect(hoverAfterDirection(battle, far, vairess, new Map(), 'right')!.x).toBeLessThanOrEqual(2 + BLINK_RANGE)
  })

  it('says what to do while aiming', () => {
    const controls = { mode: { kind: 'targeting', unit: 'v', move: 'fairydust' } as Mode, selected: vairess, arrow: [] }
    expect(statusLine(battle, controls)).toContain('Fairydust')
  })
})

describe('the command and the fight card', () => {
  it('sends useFaeTalent, with the tile only for an aimed talent', () => {
    expect(talentCommand('v', 'blink', { x: 1, y: 1 })).toEqual({ type: 'useFaeTalent', unit: 'v', talent: 'blink', target: { x: 1, y: 1 } })
    expect(talentCommand('v', 'sparkleshield')).toEqual({ type: 'useFaeTalent', unit: 'v', talent: 'sparkleshield' })
  })

  it('names each talent’s result under its picture, and a Fae trick dodge', () => {
    expect(resultText({ unitId: 'e1', change: 'dusted', amount: 0 })).toBe('Dusted')
    expect(resultText({ unitId: 'v', change: 'sparkle', amount: 0 })).toBe('Sparkleshield')
    expect(resultText({ unitId: 'v', change: 'dodge', amount: 0, slippedAway: true })).toBe('Slipped away!')
  })
})
