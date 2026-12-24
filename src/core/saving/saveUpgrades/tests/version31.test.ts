/**
 * Upgrading saves to version 31 (see ../version31.ts).
 * Each test reads an old save through readSave, so it runs every later upgrade too.
 */
import { describe, expect, it } from 'vitest'
import { readSave } from '../../saveFormat'
import { createNewGame, SAVE_VERSION } from '../../../gameState'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'

/** A saved battle with one hero holding a sword and carrying a hand crossbow, as version 30 saved it. */
function oldBattle() {
  return { units: [{ id: 'a1', weapon: 'short-sword', spareWeapon: { weapon: 'hand-crossbow', attack: 4 } }] }
}

describe('upgrading a save to version 31 (one weapon each)', () => {
  it('upgrades a version 30 save: secondary weapons go back to the stash and the slot is gone', () => {
    const fresh = createNewGame(1000)
    const hero = { ...makeTestAdventurer(), gear: { weapon: 'short-sword', armor: 'padded-vest', secondary: 'hand-crossbow' } }
    const bare = { ...makeTestAdventurer({ id: 'a2' }), gear: { weapon: null, armor: null, secondary: null } }
    const recruit = { ...makeTestAdventurer({ id: 'a3' }), gear: { weapon: null, armor: null, secondary: null } }
    const oldSave = { ...fresh, version: 30, stash: ['dagger'], adventurers: [hero, bare], recruits: [recruit] }
    const upgraded = readSave(JSON.stringify(oldSave))!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.stash).toEqual(['dagger', 'hand-crossbow'])
    expect(upgraded.adventurers[0].gear).toEqual({ weapon: 'short-sword', armor: 'padded-vest' })
    expect(upgraded.adventurers[1].gear).toEqual({ weapon: null, armor: null })
    expect(upgraded.recruits[0].gear).toEqual({ weapon: null, armor: null })
  })

  it('drops the spare weapon from units in a quest battle, a fight and the last fight’s result', () => {
    const fresh = createNewGame(1000)
    const quest = { id: 'q1', event: { title: 'x', text: 'y', choices: [], setup: '', aftermath: '' }, battle: oldBattle() }
    const fight = { id: 'f1', battle: oldBattle() }
    const waiting = { id: 'f2', battle: null }
    const fightResult = { fight: 'f0', result: 'won', battle: oldBattle() }
    const oldSave = { ...fresh, version: 30, activeQuest: quest, fights: [fight, waiting], fightResult }
    const upgraded = readSave(JSON.stringify(oldSave))!
    const battles = [upgraded.activeQuest!.battle!, upgraded.fights[0].battle!, upgraded.fightResult!.battle]
    for (const battle of battles) {
      expect(battle.units[0]).toEqual({ id: 'a1', weapon: 'short-sword' })
    }
    expect(upgraded.fights[1].battle).toBeNull()
  })

  it('upgrades a version 30 save with no secondary weapons and leaves it as it was', () => {
    const fresh = createNewGame(1000)
    const upgraded = readSave(JSON.stringify({ ...fresh, version: 30 }))!
    expect(upgraded).toEqual(fresh)
  })
})
