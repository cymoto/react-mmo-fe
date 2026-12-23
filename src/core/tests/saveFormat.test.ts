import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../actions'
import { applyAction } from '../applyAction'
import { readSave, writeSave } from '../saveFormat'
import { createNewGame, SAVE_VERSION, type GameState } from '../gameState'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { makeTestBattle } from '../../battle/tests/testBattle'
import { makeTestUnit } from '../../battle/tests/testUnit'
import { startingBrain } from '../../battle/ai/brain'
import { ENEMIES } from '../../battle/enemies'
import { emptySupplies } from '../../map/resources'

/** A game (from moment 1000) with one adventurer, a1, out on the first quest on the board. */
function gameOnQuest(): GameState {
  const game = { ...createNewGame(1000), adventurers: [makeTestAdventurer()] }
  const ticked = applyAction(game, { type: 'tick', now: 1000, player: LOCAL_PLAYER })
  return applyAction(ticked, { type: 'startQuest', offer: 'q1', party: ['a1'], player: LOCAL_PLAYER })
}

describe('save format', () => {
  it('reads back exactly what it wrote', () => {
    const game = { ...createNewGame(1000), copper: 123 }
    expect(readSave(writeSave(game))).toEqual(game)
  })

  it('gives null for text that is not a save', () => {
    expect(readSave('not json')).toBeNull()
    expect(readSave('{"hello": 1}')).toBeNull()
  })

  it('gives null for a save from an unknown version', () => {
    const text = JSON.stringify({ ...createNewGame(1000), version: 999 })
    expect(readSave(text)).toBeNull()
  })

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
      gear: { weapon: null, armor: null, secondary: null },
      deity: null,
      blessingsBought: 0,
      // Version 8 teaches Firebolt to anyone with the Intelligence that used to give it for free.
      spells: ['firebolt'],
    })
    expect(upgraded?.recruits[0].gear).toEqual({ weapon: null, armor: null, secondary: null })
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

  it('upgrades a version 7 save (from before learned spells and parrying)', () => {
    const stats = { ...makeTestAdventurer().stats, intelligence: 4, faith: 3, strength: 1, toughness: 1 }
    const { spells: _s, ...oldMage } = makeTestAdventurer({ stats, deity: 'sun', gear: { weapon: null, armor: 'leather-armor' } })
    const { spells: _r, ...oldRecruit } = makeTestAdventurer({ id: 'a2' })
    const { canParry: _p, cantMoveAndShoot: _c, ...oldPriest } = makeTestUnit({ id: 'a1', spells: ['sunlight', 'moonbeam'] as never })
    const { parry: _q, ...oldBattle } = makeTestBattle([oldPriest as never])
    const onQuest = gameOnQuest()
    const older = {
      ...onQuest,
      version: 7,
      adventurers: [oldMage],
      recruits: [oldRecruit],
      activeQuest: { ...onQuest.activeQuest!, battle: oldBattle },
    }
    const upgraded = readSave(JSON.stringify(older))!
    // They keep what they could cast before: Firebolt from Intelligence, a miracle from their deity (now Heal).
    expect(upgraded.adventurers[0].spells).toEqual(['firebolt', 'heal'])
    expect(upgraded.recruits[0].spells).toEqual([])
    // Leather armor now needs Strength and Toughness 2, so it goes back to the stash.
    expect(upgraded.adventurers[0].gear.armor).toBeNull()
    expect(upgraded.stash).toEqual(['leather-armor'])
    const battle = upgraded.activeQuest!.battle!
    expect(battle.parry).toBeNull()
    expect(battle.units[0]).toMatchObject({ spells: ['heal'], canParry: false, cantMoveAndShoot: false })
  })

  it('upgrades a version 8 save (from before Charisma was taken out)', () => {
    const startingStats = { ...makeTestAdventurer().stats, charisma: 2 }
    // Two bought points went into Charisma (2 -> 4), so they come back as points to spend.
    const stats = { ...startingStats, charisma: 4 }
    const hired = { ...makeTestAdventurer({ attributePoints: 1 }), stats, startingStats }
    const recruit = { ...makeTestAdventurer({ id: 'a2' }), stats: startingStats, startingStats }
    const older = { ...createNewGame(1000), version: 8, adventurers: [hired], recruits: [recruit] }
    const upgraded = readSave(JSON.stringify(older))!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.adventurers[0].stats).toEqual(makeTestAdventurer().stats)
    expect(upgraded.adventurers[0].startingStats).toEqual(makeTestAdventurer().stats)
    expect(upgraded.adventurers[0].attributePoints).toBe(3)
    expect(upgraded.recruits[0].stats).not.toHaveProperty('charisma')
    expect(upgraded.recruits[0].attributePoints).toBe(0)
  })

  it('upgrades a version 9 save (from before the rifle became a musket)', () => {
    const gunner = { ...makeTestAdventurer(), gear: { weapon: 'rifle', armor: null } }
    const older = {
      ...createNewGame(1000),
      version: 9,
      adventurers: [gunner],
      recruits: [makeTestAdventurer({ id: 'a2' })],
      stash: ['rifle', 'dagger'],
      questResult: { loot: 'rifle' },
    }
    const upgraded = readSave(JSON.stringify(older))!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.adventurers[0].gear.weapon).toBe('musket')
    expect(upgraded.stash).toEqual(['musket', 'dagger'])
    expect(upgraded.questResult).toMatchObject({ loot: 'musket' })
  })

  it('upgrades a version 10 save (from before lakes): a battle under way gets no lakes', () => {
    const onQuest = gameOnQuest()
    const { lakes: _l, ...oldMap } = makeTestBattle([]).map
    const older = { ...onQuest, version: 10, activeQuest: { ...onQuest.activeQuest!, battle: { ...makeTestBattle([]), map: oldMap } } }
    const upgraded = readSave(JSON.stringify(older))!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.activeQuest!.battle!.map.lakes).toEqual([])
  })

  it('upgrades a version 11 save (from before the mortar): battle units get normal reach and can dodge', () => {
    const onQuest = gameOnQuest()
    const { minAttackRange: _m, arcs: _a, noDodge: _n, ...oldUnit } = makeTestUnit()
    const older = { ...onQuest, version: 11, activeQuest: { ...onQuest.activeQuest!, battle: makeTestBattle([oldUnit as never]) } }
    const upgraded = readSave(JSON.stringify(older))!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.activeQuest!.battle!.units[0]).toMatchObject({ minAttackRange: 1, arcs: false, noDodge: false })
  })

  it('keeps a quest under way when reading back a save', () => {
    const onQuest = gameOnQuest()
    expect(onQuest.activeQuest).not.toBeNull()
    expect(readSave(writeSave(onQuest))).toEqual(onQuest)
  })

  it('keeps the roster when reading back a save', () => {
    const game = { ...createNewGame(1000), adventurers: [makeTestAdventurer()] }
    expect(readSave(writeSave(game))).toEqual(game)
  })

  it('upgrades a version 12 save: Mines become copper mines in the first village, and a quest under way gets no supplies', () => {
    const { map: _map, ...withoutMap } = createNewGame(1000)
    const oldSave = JSON.stringify({ ...withoutMap, version: 12, buildings: { mine: 4 }, activeQuest: null })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.map.villages).toHaveLength(5)
    expect(upgraded.map.villages[0].buildings.copperMine).toBe(4)
    expect(upgraded.map.kingdomName).toBeNull()
    expect(upgraded).not.toHaveProperty('buildings')
  })

  it('upgrades a version 12 save: a quest and battle under way get no supplies, and its units no ammo', () => {
    const quest = { id: 'q1', battle: { units: [{ id: 'a1', side: 'party' }] } }
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 12, activeQuest: quest })
    const upgraded = readSave(oldSave)!
    expect(upgraded.activeQuest?.supplies).toEqual(emptySupplies())
    expect(upgraded.activeQuest?.battle?.supplies).toEqual(emptySupplies())
    expect(upgraded.activeQuest?.battle?.units[0].ammo).toBeNull()
  })

  it('upgrades a version 13 save: in a battle under way, heroes hold their main weapon and enemies get their kind’s ability', () => {
    const adventurer = makeTestAdventurer({ id: 'a1', gear: { weapon: 'short-sword', armor: null } })
    const units = [{ id: 'a1', side: 'party' }, { id: 'e1', side: 'enemy', kind: 'wraith' }, { id: 'e2', side: 'enemy', kind: 'skeleton' }]
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 13, adventurers: [adventurer], activeQuest: { id: 'q1', battle: { units } } })
    const upgraded = readSave(oldSave)!.activeQuest!.battle!.units
    expect(upgraded[0]).toMatchObject({ weapon: 'short-sword', spareWeapon: null, ability: null })
    expect(upgraded[1]).toMatchObject({ weapon: null, spareWeapon: null, ability: ENEMIES.wraith.ability })
    expect(upgraded[2].ability).toBeNull()
  })

  it('upgrades a version 13 save: adventurers get an empty secondary weapon slot', () => {
    const adventurer = makeTestAdventurer({ gear: { weapon: 'short-sword', armor: null } })
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 13, adventurers: [adventurer] })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.adventurers[0].gear).toEqual({ weapon: 'short-sword', armor: null, secondary: null })
  })

  it('upgrades a version 14 save: units in a battle under way have no Barrier', () => {
    const quest = { battle: { units: [{ id: 'a1', side: 'party' }] } }
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 14, activeQuest: quest })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.activeQuest?.battle?.units[0].barrierTurns).toBe(0)
  })

  it('upgrades a version 15 save: every village gets 0 stables', () => {
    const game = createNewGame(1000)
    const villages = game.map.villages.map(({ buildings: { stable: _stable, ...rest }, ...village }) => ({ ...village, buildings: rest }))
    const oldSave = JSON.stringify({ ...game, version: 15, map: { ...game.map, villages } })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.map.villages.map((village) => village.buildings.stable)).toEqual([0, 0, 0, 0, 0])
  })

  it('upgrades a version 16 save: a battle under way gets no fight scenes yet', () => {
    const quest = { battle: { units: [] } }
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 16, activeQuest: quest })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.activeQuest?.battle).toMatchObject({ scenes: [], nextSceneId: 1 })
  })

  it('upgrades a version 17 save: old-style fight scenes are dropped', () => {
    const quest = { battle: { units: [], scenes: [{ id: 1, attackerId: 'e1' }], nextSceneId: 2 } }
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 17, activeQuest: quest })
    const upgraded = readSave(oldSave)!
    expect(upgraded.activeQuest?.battle).toMatchObject({ scenes: [], nextSceneId: 2 })
  })

  it('upgrades a version 18 save: a main weapon carried as the secondary goes back to the stash', () => {
    const adventurer = makeTestAdventurer({ gear: { weapon: 'short-sword', armor: null, secondary: 'hunting-bow' } })
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 18, adventurers: [adventurer], stash: ['dagger'] })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.adventurers[0].gear).toEqual({ weapon: 'short-sword', armor: null, secondary: null })
    expect(upgraded.stash).toEqual(['dagger', 'hunting-bow'])
  })

  it('upgrades a version 19 save: the map gets an empty tally and an old away notice is dropped', () => {
    const { tally: _tally, ...map } = createNewGame(1000).map
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 19, map, awayEarnings: { copper: 50, seconds: 50 } })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.map.tally).toEqual({ convoysArrived: 0, convoysRobbed: 0, raidsBeaten: 0, raidsLost: 0 })
    expect(upgraded.awayEarnings).toBeNull()
  })

  it('upgrades a version 20 save: a battle under way has nobody hasted and no ice', () => {
    const quest = { battle: { units: [{ id: 'a1' }], scenes: [], nextSceneId: 1 } }
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 20, activeQuest: quest })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.activeQuest?.battle).toMatchObject({ units: [{ id: 'a1', hasteTurns: 0 }], ice: [] })
  })

  it('upgrades a version 21 save: a battle under way has no forests', () => {
    const quest = { battle: { units: [], map: { cols: 8, rows: 6, walls: [], lakes: [] }, ice: [] } }
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 21, activeQuest: quest })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.activeQuest?.battle?.map.forests).toEqual([])
  })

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
    expect(upgraded.adventurers[0].gear).toEqual({ weapon: 'lance-and-shield', armor: 'padded-vest', secondary: null })
    expect(upgraded.recruits[0].gear.weapon).toBe('lance-and-shield')
    expect(upgraded.activeQuest?.battle?.units[0]).toMatchObject({ weapon: 'lance-and-shield', spareWeapon: { weapon: 'lance-and-shield', attack: 3 } })
    expect(upgraded.questResult?.loot).toBe('lance-and-shield')
  })

  it('upgrades a version 28 save with nothing to rename and leaves it as it was', () => {
    const fresh = createNewGame(1000)
    const upgraded = readSave(JSON.stringify({ ...fresh, version: 28 }))!
    expect(upgraded).toEqual(fresh)
  })

  it('upgrades a version 29 save: one garrison per village (extras refunded), troops on nobody, and no fights or upkeep yet', () => {
    const fresh = createNewGame(1000)
    // What villages, convoys and the game looked like before troops: none of the new fields.
    const oldVillage = (garrison: number) => {
      const { garrisonLevel: _l, troops: _t, escort: _e, ...village } = fresh.map.villages[0]
      return { ...village, buildings: { ...village.buildings, garrison } }
    }
    const oldConvoy = { id: 'c1', village: 'v1', load: { copper: 5, gunpowder: 0, arrows: 0, reverence: 0, crystals: 0 }, leftAt: 0, arrivesAt: 10 }
    const { fights: _f, nextFightNumber: _n, fightResult: _r, upkeepOwed: _u, ...oldGame } = fresh
    const oldSave = {
      ...oldGame,
      version: 29,
      copper: 100,
      map: { ...fresh.map, villages: [oldVillage(3), oldVillage(1), oldVillage(0)], convoys: [oldConvoy] },
    }
    const upgraded = readSave(JSON.stringify(oldSave))!
    expect(upgraded.version).toBe(SAVE_VERSION)
    // The 2nd and 3rd garrisons cost 40,000 and 80,000, so 120,000 comes back.
    expect(upgraded.copper).toBe(120_100)
    expect(upgraded.map.villages.map((village) => village.buildings.garrison)).toEqual([1, 1, 0])
    expect(upgraded.map.villages.map((village) => village.garrisonLevel)).toEqual([1, 1, 0])
    for (const village of upgraded.map.villages) {
      expect(village.troops).toEqual({ rifleman: 0, guard: 0, mortarman: 0, priest: 0 })
      expect(village.escort).toEqual({ rifleman: 0, guard: 0, mortarman: 0, priest: 0 })
    }
    expect(upgraded.map.convoys[0]).toEqual({ ...oldConvoy, troops: { rifleman: 0, guard: 0, mortarman: 0, priest: 0 }, roadCheckAt: null, frozenAt: null })
    expect(upgraded.fights).toEqual([])
    expect(upgraded.nextFightNumber).toBe(1)
    expect(upgraded.fightResult).toBeNull()
    expect(upgraded.upkeepOwed).toBe(0)
  })

  it('reads a version 30 save from before the fight result was added, as having no result', () => {
    const { fightResult: _r, ...game } = createNewGame(1000)
    expect(readSave(JSON.stringify(game))?.fightResult ?? null).toBeNull()
  })

  it('gives null for a save with no list of fights', () => {
    const { fights: _fights, ...game } = createNewGame(1000)
    expect(readSave(JSON.stringify(game))).toBeNull()
  })

  it('gives null for a save with no inbox', () => {
    const { mail: _mail, ...game } = createNewGame(1000)
    expect(readSave(JSON.stringify(game))).toBeNull()
  })
})
