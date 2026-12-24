/**
 * Upgrading saves to versions 23 to 28 (see ../versions23to28.ts).
 * Each test reads an old save through readSave, so it runs every later upgrade too.
 */
import { describe, expect, it } from 'vitest'
import { readSave } from '../../saveFormat'
import { createNewGame, SAVE_VERSION } from '../../../gameState'

describe('upgrading a save to versions 23 to 28 (moods, bandit camps, event lines, mail, quest consequences, challenge ratings)', () => {
  it('upgrades a version 22 save: every village is in no mood', () => {
    const game = createNewGame(1000)
    const villages = game.map.villages.map(({ mood: _mood, ...village }) => village)
    const oldSave = JSON.stringify({ ...game, version: 22, map: { ...game.map, villages } })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.map.villages.every((village) => village.mood === null)).toBe(true)
  })

  it('upgrades a version 23 save: no bandit camps, and no quest clears one', () => {
    const game = createNewGame(1000)
    const villages = game.map.villages.map(({ banditCamp: _camp, ...village }) => village)
    const offers = [{ id: 'q1', name: 'x', villain: 'y', place: 'z', stops: 3, seed: 1, reward: { copper: 1, experience: 1 } }]
    const oldSave = JSON.stringify({ ...game, version: 23, map: { ...game.map, villages }, questOffers: offers })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.map.villages.every((village) => village.banditCamp === false)).toBe(true)
    expect(upgraded.questOffers[0].clearsCamp).toBeNull()
  })

  it('upgrades a version 22 save: the last quest made no village grateful', () => {
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 22, questResult: { cameHome: true } })
    expect(readSave(oldSave)!.questResult).toMatchObject({ cameHome: true, helpedVillage: null })
  })

  it('upgrades a version 23 save: the quest under way and the last quest cleared no camp', () => {
    const quest = { id: 'q1', event: { title: 'x', text: 'y', choices: [] } }
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 23, activeQuest: quest, questResult: { cameHome: true } })
    const upgraded = readSave(oldSave)!
    expect(upgraded.activeQuest?.clearsCamp).toBeNull()
    expect(upgraded.questResult).toMatchObject({ clearedCamp: null })
  })

  it('upgrades a version 24 save: the stop under way has no setup or aftermath line', () => {
    const quest = { id: 'q1', event: { title: 'x', text: 'y', choices: [] } }
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 24, activeQuest: quest })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.activeQuest?.event).toMatchObject({ setup: '', aftermath: '' })
  })

  it('upgrades a version 25 save: an empty inbox whose clock starts at the last tick', () => {
    const { mail: _mail, ...game } = createNewGame(1000)
    const oldSave = JSON.stringify({ ...game, version: 25, lastTickAt: 7000 })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.mail).toMatchObject({ letters: [], nextLetterNumber: 1, clock: 7000 })
    expect(typeof upgraded.mail.seed).toBe('number')
  })

  it('upgrades a version 26 save: the quest’s next-battle notes get no enemy percents and no buffs', () => {
    const nextFight = { start: ['ambush'], enemies: { skeleton: 1 }, bossPercent: -10, ready: [] }
    const quest = { id: 'q1', nextFight, event: { title: 'x', text: 'y', choices: [], setup: '', aftermath: '' } }
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 26, activeQuest: quest })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.activeQuest?.nextFight).toEqual({ ...nextFight, enemyHp: 0, enemyAttack: 0, buffs: {} })
    expect(readSave(JSON.stringify({ ...createNewGame(1000), version: 26 }))?.activeQuest).toBeNull()
  })

  it('upgrades a version 27 save: every quest on the board and the one under way are challenge rating 1', () => {
    const fresh = createNewGame(1000)
    const offers = fresh.questOffers.map(({ challengeRating: _cr, ...offer }) => offer)
    const quest = { id: 'q1', event: { title: 'x', text: 'y', choices: [], setup: '', aftermath: '' } }
    const upgraded = readSave(JSON.stringify({ ...fresh, version: 27, questOffers: offers, activeQuest: quest }))!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.questOffers.every((offer) => offer.challengeRating === 1)).toBe(true)
    expect(upgraded.activeQuest?.challengeRating).toBe(1)
    expect(readSave(JSON.stringify({ ...fresh, version: 27, questOffers: offers }))?.activeQuest).toBeNull()
  })
})
