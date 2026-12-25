/**
 * Upgrading saves to versions 2 to 7 (see ../versions2to7.ts).
 * Each test reads an old save through readSave, so it runs every later upgrade too.
 */
import { describe, expect, it } from 'vitest'
import { readSave } from '../../saveFormat'
import { createNewGame, SAVE_VERSION } from '../../../gameState'
import { makeTestBattle } from '../../../../battle/tests/testBattle'
import { makeTestUnit } from '../../../../battle/tests/testUnit'
import { startingBrain } from '../../../../battle/ai/brain'
import { gameOnQuest } from '../../../tests/gameOnQuest'

describe('upgrading a save to versions 2 to 7 (buildings, the inn, the armory, quests, battles, enemy AI)', () => {
  it('upgrades a version 1 save (from before the shop) and keeps its copper', () => {
    const oldSave = JSON.stringify({ version: 1, copper: 500, lastTickAt: 1000 })
    const upgraded = readSave(oldSave)
    expect(upgraded?.version).toBe(SAVE_VERSION)
    expect(upgraded?.copper).toBe(500)
    expect(upgraded?.map.villages[0].buildings.copperMine).toBe(0)
    expect(upgraded?.adventurers).toEqual([])
  })

  it('upgrades a version 2 save (from before the inn) with an empty roster and an inn ready to refresh', () => {
    const oldSave = JSON.stringify({
      version: 2,
      copper: 500,
      lastTickAt: 1000,
      buildings: { mine: 3 },
      awayEarnings: null,
    })
    const upgraded = readSave(oldSave)
    // Version 13 turned the 3 Mines into copper mines in the first village.
    expect(upgraded?.map.villages[0].buildings.copperMine).toBe(3)
    expect(upgraded).toMatchObject({
      version: SAVE_VERSION,
      copper: 500,
      lastTickAt: 1000,
      awayEarnings: null,
      seed: 1000,
      nextAdventurerNumber: 1,
      adventurers: [],
      recruits: [],
      recruitsRefreshAt: 1000,
      stash: [],
      questOffers: [],
      nextQuestNumber: 1,
      activeQuest: null,
      questResult: null,
    })
  })

  it('upgrades a version 3 save (from before the armory) with an empty stash and no gear or deity yet', () => {
    const stats = { strength: 2, intelligence: 3, agility: 1, wisdom: 4, faith: 5, charisma: 1, toughness: 2 }
    const oldAdventurer = { id: 'a1', name: 'Mira', level: 2, experience: 10, skillPoints: 4, attributePoints: 0, stats }
    const oldSave = JSON.stringify({
      ...createNewGame(1000),
      version: 3,
      adventurers: [oldAdventurer],
      recruits: [{ ...oldAdventurer, id: 'a2' }],
      stash: undefined,
    })
    const upgraded = readSave(oldSave)
    expect(upgraded?.version).toBe(SAVE_VERSION)
    expect(upgraded?.stash).toEqual([])
    // Version 9 took Charisma away, so the stats come back without it.
    const { charisma: _c, ...statsWithoutCharisma } = stats
    expect(upgraded?.adventurers[0]).toEqual({
      ...oldAdventurer,
      stats: statsWithoutCharisma,
      startingStats: statsWithoutCharisma,
      gear: { weapon: null, armor: null },
      deity: null,
      blessingsBought: 0,
      // Version 8 teaches Firebolt to anyone with the Intelligence that used to give it for free.
      spells: ['firebolt'],
      // Version 32 gave every hero a random look (checked in version32.test.ts).
      look: upgraded?.adventurers[0].look,
    })
    expect(upgraded?.recruits[0].gear).toEqual({ weapon: null, armor: null })
  })

  it('upgrades a version 4 save (from before quests) with an empty quest board and no quest under way', () => {
    const { questOffers: _o, nextQuestNumber: _n, activeQuest: _a, questResult: _r, ...older } = createNewGame(1000)
    const upgraded = readSave(JSON.stringify({ ...older, version: 4, copper: 77 }))
    expect(upgraded).toEqual({ ...createNewGame(1000), copper: 77 })
  })

  it('upgrades a version 5 save (from before battles): a quest under way has no battle yet', () => {
    const onQuest = gameOnQuest()
    const { battle: _b, ...olderQuest } = onQuest.activeQuest!
    const upgraded = readSave(JSON.stringify({ ...onQuest, version: 5, activeQuest: olderQuest }))
    // Versions 13 and 26 make a new world map and mail seed from the save's seed, so only compare the rest.
    expect({ ...upgraded, map: onQuest.map, mail: onQuest.mail }).toEqual(onQuest)
    expect(readSave(JSON.stringify({ ...createNewGame(1000), version: 5 }))).toEqual(createNewGame(1000))
  })

  it('upgrades a version 6 save (from before enemy AI): battle units get AI brains', () => {
    const onQuest = gameOnQuest()
    const { ai: _a, ...hero } = makeTestUnit({ id: 'a1' })
    const { ai: _b, ...spearman } = makeTestUnit({ id: 'e1', side: 'enemy', kind: 'spearman' })
    const { ai: _c, ...boss } = makeTestUnit({ id: 'boss', side: 'enemy', kind: 'boss' })
    const oldBattle = { ...makeTestBattle([]), units: [hero, spearman, boss] }
    const older = { ...onQuest, version: 6, activeQuest: { ...onQuest.activeQuest!, battle: oldBattle } }
    const units = readSave(JSON.stringify(older))!.activeQuest!.battle!.units
    expect(units.map((unit) => unit.ai)).toEqual([null, startingBrain(['guardian']), startingBrain(['brute'])])
  })
})
