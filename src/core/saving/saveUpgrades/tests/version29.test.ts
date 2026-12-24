/**
 * Upgrading saves to version 29 (see ../version29.ts).
 * Each test reads an old save through readSave, so it runs every later upgrade too.
 */
import { describe, expect, it } from 'vitest'
import { readSave } from '../../saveFormat'
import { createNewGame, SAVE_VERSION } from '../../../gameState'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'

describe('upgrading a save to version 29 (the lance and shield)', () => {
  it('upgrades a version 28 save: every sword and shield becomes a lance and shield', () => {
    const fresh = createNewGame(1000)
    const hero = { ...makeTestAdventurer(), gear: { weapon: 'sword-and-shield', armor: 'padded-vest', secondary: null } }
    const recruit = { ...makeTestAdventurer({ id: 'a2' }), gear: { weapon: 'sword-and-shield', armor: null, secondary: null } }
    const unit = { id: 'a1', weapon: 'sword-and-shield', spareWeapon: { weapon: 'sword-and-shield', attack: 3 } }
    const quest = { id: 'q1', event: { title: 'x', text: 'y', choices: [], setup: '', aftermath: '' }, battle: { units: [unit] } }
    const oldSave = {
      ...fresh,
      version: 28,
      stash: ['sword-and-shield', 'dagger', 'sword-and-shield'],
      adventurers: [hero],
      recruits: [recruit],
      activeQuest: quest,
      questResult: { cameHome: true, loot: 'sword-and-shield' },
    }
    const upgraded = readSave(JSON.stringify(oldSave))!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.stash).toEqual(['lance-and-shield', 'dagger', 'lance-and-shield'])
    // (Version 31 then takes the secondary slot and spare weapons away.)
    expect(upgraded.adventurers[0].gear).toEqual({ weapon: 'lance-and-shield', armor: 'padded-vest' })
    expect(upgraded.recruits[0].gear.weapon).toBe('lance-and-shield')
    expect(upgraded.activeQuest?.battle?.units[0]).toEqual({ id: 'a1', weapon: 'lance-and-shield' })
    expect(upgraded.questResult?.loot).toBe('lance-and-shield')
  })

  it('upgrades a version 28 save with nothing to rename and leaves it as it was', () => {
    const fresh = createNewGame(1000)
    const upgraded = readSave(JSON.stringify({ ...fresh, version: 28 }))!
    expect(upgraded).toEqual(fresh)
  })
})
