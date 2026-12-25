/**
 * Upgrading saves to version 33 (see ../version33.ts): villages that never set an escort
 * get the default one, 1 of each troop (n: "default to sending 1 of each soldier type with each convoy").
 */
import { describe, expect, it } from 'vitest'
import { readSave } from '../../saveFormat'
import { createNewGame } from '../../../gameState'
import { DEFAULT_ESCORT } from '../../../../config/garrison'
import { noTroops } from '../../../../config/troops'

/** A version 32 save whose first village has this escort, and the rest none. */
function oldSave(firstEscort: Record<string, number>) {
  const game = createNewGame(1000)
  const [first, ...rest] = game.map.villages
  const villages = [{ ...first, escort: firstEscort }, ...rest.map((village) => ({ ...village, escort: noTroops() }))]
  return JSON.stringify({ ...game, version: 32, map: { ...game.map, villages } })
}

describe('upgrading to version 33', () => {
  it('gives every village with no escort set the default escort of 1 of each troop', () => {
    const state = readSave(oldSave(noTroops()))!
    for (const village of state.map.villages) expect(village.escort).toEqual(DEFAULT_ESCORT)
  })

  it('keeps an escort the player already set', () => {
    const picked = { ...noTroops(), guard: 3 }
    const state = readSave(oldSave(picked))!
    expect(state.map.villages[0].escort).toEqual(picked)
  })
})
