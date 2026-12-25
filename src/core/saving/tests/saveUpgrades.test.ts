/**
 * The upgrade loop itself (saveUpgrades.ts): it runs the steps one version at a
 * time and leaves alone anything it has no step for. There are no steps yet:
 * version 34 started everyone fresh, so older saves stay old and read as no save.
 */
import { describe, expect, it } from 'vitest'
import { upgradeOldSave } from '../saveUpgrades'
import { createNewGame } from '../../gameState'

describe('upgrading old saves', () => {
  it('passes anything that is not a save through untouched', () => {
    expect(upgradeOldSave(null)).toBeNull()
    expect(upgradeOldSave('text')).toBe('text')
    expect(upgradeOldSave({ hello: 1 })).toEqual({ hello: 1 })
    expect(upgradeOldSave({ version: 'one' })).toEqual({ version: 'one' })
  })

  it('leaves a save of the current version as it is', () => {
    const game = createNewGame(1000)
    expect(upgradeOldSave(game)).toBe(game)
  })

  it('leaves a save from before the fresh start (version 33 or older) at its old version', () => {
    expect(upgradeOldSave({ version: 33, copper: 5 })).toEqual({ version: 33, copper: 5 })
    expect(upgradeOldSave({ version: 1, copper: 5 })).toEqual({ version: 1, copper: 5 })
  })
})
