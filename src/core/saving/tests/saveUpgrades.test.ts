/**
 * The upgrade loop itself (saveUpgrades.ts): it runs the steps one version at a
 * time and leaves alone anything it has no step for. What each step adds is
 * tested beside it, in ../saveUpgrades/tests/.
 */
import { describe, expect, it } from 'vitest'
import { upgradeOldSave } from '../saveUpgrades'
import { createNewGame, SAVE_VERSION } from '../../gameState'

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

  it('leaves a save from an unknown version as it is', () => {
    expect(upgradeOldSave({ version: 999, copper: 5 })).toEqual({ version: 999, copper: 5 })
  })

  it('brings a version 1 save all the way up to the current version', () => {
    const upgraded = upgradeOldSave({ version: 1, copper: 500, lastTickAt: 1000 }) as { version: number; copper: number }
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.copper).toBe(500)
  })

  it('upgrades the same old save the same way every time (the seeded map and mail come out alike)', () => {
    const oldSave = { version: 1, copper: 500, lastTickAt: 123_456 }
    expect(upgradeOldSave(oldSave)).toEqual(upgradeOldSave(oldSave))
  })
})
