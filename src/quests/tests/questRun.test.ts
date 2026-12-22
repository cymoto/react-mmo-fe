import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import { playBattle } from '../../battle/tests/testBattlePlayer'
import { createNewGame, type GameState } from '../../core/gameState'
import { fillQuestBoard } from '../questBoard'
import { HELPED_TRAVELLERS_TAG } from '../../config/quests'
import { continueQuest, isOnQuest, MAX_PARTY, pickChoice, startQuest } from '../questRun'
import { maxHp } from '../../heroes/stats'
import { makeTestEvent, makeTestLibrary } from '../story/tests/testStory'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'

const stats = { strength: 1, intelligence: 1, agility: 1, wisdom: 1, faith: 1, toughness: 1 }
// Strong enough to win the battle at the end of a quest on their own.
const strong = { ...stats, strength: 9, toughness: 9, agility: 4 }
const mira = makeTestAdventurer({ id: 'a1', name: 'Mira', stats: strong })
const bram = makeTestAdventurer({ id: 'a2', name: 'Bram', stats: strong })

const healAndHurt = makeTestEvent({
  id: 'fork',
  title: 'A fork near {place}',
  text: '{voters} reach a fork {spot}.',
  choices: [
    { label: 'Rest', tags: ['cautious'], chosen: ['{voters} rest on {path}.', { stat: 'STR', add: 2 }] },
    { label: 'Run', tags: ['bold'], chosen: [{ hurt: 3, to: 'party' }] },
    { label: 'Pray', tags: ['holy'], requires: { stat: 'FAI', atLeast: 5 }, chosen: ['You pray.'] },
  ],
})
const wolves = makeTestEvent({ id: 'wolves', title: 'Wolves', choices: [{ label: 'Fight', tags: ['brave'], chosen: ['Grr.'] }] })
const library = makeTestLibrary({ events: [healAndHurt, wolves] })

/** A game with two adventurers hired and a full quest board. */
function readyGame(): GameState {
  return fillQuestBoard({ ...createNewGame(0, 3), adventurers: [mira, bram] }, library)
}

function start(state: GameState, party = ['a1', 'a2']): GameState {
  return startQuest(state, { type: 'startQuest', offer: state.questOffers[0].id, party, player: LOCAL_PLAYER }, library)
}

function pick(state: GameState, choice: number): GameState {
  return pickChoice(state, { type: 'pickChoice', quest: state.activeQuest!.id, choice, player: LOCAL_PLAYER })
}

function next(state: GameState): GameState {
  return continueQuest(state, { type: 'continueQuest', quest: state.activeQuest!.id, player: LOCAL_PLAYER }, library)
}

describe('startQuest', () => {
  it('starts the quest with the party at full HP and the first stop ready', () => {
    const state = readyGame()
    const offer = state.questOffers[0]
    const quest = start(state).activeQuest!
    expect(quest.id).toBe(offer.id)
    expect(quest.party).toEqual(['a1', 'a2'])
    expect(quest.hp).toEqual({ a1: maxHp(mira.stats, 1), a2: maxHp(bram.stats, 1) })
    expect(quest.stopsDone).toBe(0)
    expect(quest.outcome).toBeNull()
    expect(['fork', 'wolves']).toContain(quest.event.piece)
  })

  it('takes the quest off the board', () => {
    const state = readyGame()
    const started = start(state)
    expect(started.questOffers.map((o) => o.id)).not.toContain(state.questOffers[0].id)
  })

  it('fills in the place, the location words and the party names', () => {
    let state = start(readyGame())
    // Keep starting fresh games until the fork comes up first, so the test can read its text.
    for (let seed = 0; state.activeQuest!.event.piece !== 'fork'; seed++) {
      state = start(fillQuestBoard({ ...createNewGame(0, seed), adventurers: [mira, bram] }, library))
    }
    const event = state.activeQuest!.event
    expect(event.title).toBe(`A fork near ${state.activeQuest!.place}`)
    expect(event.text).toBe('Mira and Bram reach a fork beside the road.')
  })

  it('hides a choice the party can\'t meet, and shows it when someone can', () => {
    const findFork = (party: typeof mira[]) => {
      for (let seed = 0; ; seed++) {
        const s = start(fillQuestBoard({ ...createNewGame(0, seed), adventurers: party }, library), party.map((a) => a.id))
        if (s.activeQuest!.event.piece === 'fork') return s.activeQuest!.event
      }
    }
    expect(findFork([mira, bram]).choices.map((c) => c.label)).toEqual(['Rest', 'Run'])
    const devout = makeTestAdventurer({ id: 'a1', name: 'Mira', stats: { ...stats, faith: 5 } })
    expect(findFork([devout, bram]).choices.map((c) => c.label)).toEqual(['Rest', 'Run', 'Pray'])
  })

  it('does nothing with an empty party, too big a party, someone not hired, or the same person twice', () => {
    const state = readyGame()
    expect(start(state, [])).toBe(state)
    expect(start(state, ['a1', 'a1'])).toBe(state)
    expect(start(state, ['a9'])).toBe(state)
    const five = Array.from({ length: MAX_PARTY + 1 }, (_, i) => makeTestAdventurer({ id: `a${i + 1}` }))
    const big = fillQuestBoard({ ...createNewGame(0, 3), adventurers: five }, library)
    expect(start(big, five.map((a) => a.id))).toBe(big)
  })

  it('does nothing while another quest is under way, or for a quest that isn\'t on the board', () => {
    const onQuest = start(readyGame())
    expect(start(onQuest)).toBe(onQuest)
    const state = readyGame()
    expect(startQuest(state, { type: 'startQuest', offer: 'q99', party: ['a1'], player: LOCAL_PLAYER }, library)).toBe(state)
  })
})

describe('isOnQuest', () => {
  it('is true for party members while the quest is under way', () => {
    const state = start(readyGame(), ['a1'])
    expect(isOnQuest(state, 'a1')).toBe(true)
    expect(isOnQuest(state, 'a2')).toBe(false)
  })
})

describe('pickChoice', () => {
  /** A started quest whose first stop is the fork. */
  function atFork(): GameState {
    for (let seed = 0; ; seed++) {
      const s = start(fillQuestBoard({ ...createNewGame(0, seed), adventurers: [mira, bram] }, library))
      if (s.activeQuest!.event.piece === 'fork') return s
    }
  }

  it('runs the choice: narration with blanks filled, and its effects', () => {
    const quest = pick(atFork(), 0).activeQuest!
    expect(quest.outcome).toEqual(['Mira and Bram rest on the road.', 'Mira and Bram feel stronger for the rest of the quest (+2 STR).'])
    expect(quest.statBonus).toEqual({ a1: { strength: 2 }, a2: { strength: 2 } })
  })

  it('changes party HP', () => {
    const quest = pick(atFork(), 1).activeQuest!
    expect(quest.hp.a1).toBe(maxHp(mira.stats, 1) - 3)
  })

  it('does nothing for a choice that isn\'t there, or once a choice was already made', () => {
    const state = atFork()
    expect(pick(state, 5)).toBe(state)
    const picked = pick(state, 0)
    expect(pick(picked, 1)).toBe(picked)
  })

  it('leaves the state it was given unchanged', () => {
    const state = atFork()
    const before = structuredClone(state)
    pick(state, 1)
    expect(state).toEqual(before)
  })
})

describe('continueQuest', () => {
  /** Plays the whole quest by always taking the first choice, and plays the battle at the end. */
  function playToEnd(state: GameState): GameState {
    let current = state
    while (current.activeQuest) current = next(current.activeQuest.battle ? playBattle(current) : pick(current, 0))
    return current
  }

  it('waits until a choice has been made', () => {
    const state = start(readyGame())
    expect(next(state)).toBe(state)
  })

  it('moves to the next stop, never the same scene twice while there are fresh ones', () => {
    const state = next(pick(start(readyGame()), 0))
    const quest = state.activeQuest!
    expect(quest.stopsDone).toBe(1)
    expect(quest.outcome).toBeNull()
    expect(quest.usedGroups).toHaveLength(2)
    expect(new Set(quest.usedGroups).size).toBe(2)
  })

  it('reuses scenes once every event was met, so a short library still finishes', () => {
    const offer = readyGame().questOffers[0]
    const ended = playToEnd(start(readyGame()))
    expect(ended.activeQuest).toBeNull()
    expect(ended.questResult?.name).toBe(offer.name)
  })

  it('pays the reward and gives every party member the experience when the party comes home', () => {
    const state = readyGame()
    const offer = state.questOffers[0]
    const ended = playToEnd(start(state, ['a1']))
    expect(ended.copper).toBe(state.copper + offer.reward.copper)
    expect(ended.questResult).toMatchObject({ cameHome: true, copper: offer.reward.copper, experience: offer.reward.experience })
    const hired = ended.adventurers.find((a) => a.id === 'a1')!
    const unpicked = ended.adventurers.find((a) => a.id === 'a2')!
    // 40 experience per stop: a 3-stop quest (120) takes a level 1 adventurer to level 2 with 20 left.
    expect(hired.level * 100 + hired.experience).toBeGreaterThan(100)
    expect(unpicked).toEqual(bram)
  })

  it('puts any loot in the stash', () => {
    const ended = playToEnd(start(readyGame()))
    const loot = ended.questResult!.loot
    expect(ended.stash).toEqual(loot ? [loot] : [])
  })

  it('pays nothing when everyone has fallen', () => {
    const state = start(readyGame())
    const quest = state.activeQuest!
    const fallen = { ...state, activeQuest: { ...quest, hp: { a1: 0, a2: 0 }, stopsDone: quest.stops - 1 } }
    const ended = next(pick(fallen, 0))
    expect(ended.copper).toBe(state.copper)
    expect(ended.questResult).toMatchObject({ cameHome: false, copper: 0, experience: 0, loot: null })
    expect(ended.adventurers).toEqual(state.adventurers)
  })
})

describe('helping travellers', () => {
  const helpful = makeTestEvent({
    id: 'traveller',
    title: 'A traveller',
    choices: [{ label: 'Help', tags: ['kind'], chosen: ['You help.', { addTag: HELPED_TRAVELLERS_TAG }] }],
  })
  const kindLibrary = makeTestLibrary({ events: [helpful] })

  /** Picks the first choice at every stop and plays every battle, until the party is home. */
  function playAll(state: GameState, lib = library): GameState {
    let current = state
    const nextStop = (game: GameState) => continueQuest(game, { type: 'continueQuest', quest: game.activeQuest!.id, player: LOCAL_PLAYER }, lib)
    while (current.activeQuest) current = nextStop(current.activeQuest.battle ? playBattle(current) : pick(current, 0))
    return current
  }

  it('makes a village grateful when the party comes home', () => {
    const state = fillQuestBoard({ ...createNewGame(0, 3), adventurers: [mira] }, kindLibrary)
    const started = startQuest(state, { type: 'startQuest', offer: state.questOffers[0].id, party: ['a1'], player: LOCAL_PLAYER }, kindLibrary)
    const game = playAll(started, kindLibrary)
    const grateful = game.map.villages.filter((village) => village.mood?.kind === 'grateful')
    expect(grateful).toHaveLength(1)
    expect(game.questResult?.helpedVillage).toBe(grateful[0].name)
  })

  it('does nothing for a party that never helped anyone', () => {
    const ended = playAll(start(readyGame()))
    expect(ended.map.villages.some((village) => village.mood?.kind === 'grateful')).toBe(false)
    expect(ended.questResult?.helpedVillage).toBeNull()
  })
})

describe('bandit camp quests', () => {
  /** A game whose first village has a bandit camp on its road, with the board filled. */
  function campGame(): GameState {
    const game = { ...createNewGame(0, 3), adventurers: [mira, bram] }
    const [first, ...rest] = game.map.villages
    return fillQuestBoard({ ...game, map: { ...game.map, villages: [{ ...first, banditCamp: true }, ...rest] } }, library)
  }

  it('the board offers a quest to clear each camp, on top of its usual quests, with a bigger reward', () => {
    const state = campGame()
    const campQuests = state.questOffers.filter((offer) => offer.clearsCamp === 'v1')
    expect(campQuests).toHaveLength(1)
    expect(campQuests[0].name).toContain(state.map.villages[0].name)
    expect(state.questOffers.filter((offer) => offer.clearsCamp === null)).toHaveLength(3)
    expect(campQuests[0].reward.copper).toBeGreaterThan(campQuests[0].stops * 1_000)
  })

  it('coming home from it clears the camp', () => {
    const state = campGame()
    const offer = state.questOffers.find((o) => o.clearsCamp === 'v1')!
    const started = startQuest(state, { type: 'startQuest', offer: offer.id, party: ['a1', 'a2'], player: LOCAL_PLAYER }, library)
    let current = started
    while (current.activeQuest) current = next(current.activeQuest.battle ? playBattle(current) : pick(current, 0))
    expect(current.questResult?.cameHome).toBe(true)
    expect(current.map.villages[0].banditCamp).toBe(false)
    expect(current.questResult?.clearedCamp).toBe(state.map.villages[0].name)
  })

  it("doesn't offer the camp twice while its quest is under way", () => {
    const state = campGame()
    const offer = state.questOffers.find((o) => o.clearsCamp === 'v1')!
    const started = startQuest(state, { type: 'startQuest', offer: offer.id, party: ['a1'], player: LOCAL_PLAYER }, library)
    expect(fillQuestBoard(started, library).questOffers.some((o) => o.clearsCamp === 'v1')).toBe(false)
  })

  it('no camp, no camp quest', () => {
    expect(readyGame().questOffers.every((offer) => offer.clearsCamp === null)).toBe(true)
  })
})

describe('setup and aftermath lines', () => {
  const detailed = makeTestEvent({
    id: 'detailed',
    title: 'Tracks',
    setup: 'Fresh tracks lead off the road.',
    aftermath: 'The road goes on toward {place}.',
    choices: [{ label: 'Follow them', tags: ['bold'], chosen: ['You follow the tracks.'] }],
  })
  const detailedLibrary = makeTestLibrary({ events: [detailed] })

  it('the outcome ends with the aftermath line, after what the choice did', () => {
    const state = fillQuestBoard({ ...createNewGame(0, 3), adventurers: [mira] }, detailedLibrary)
    const started = startQuest(state, { type: 'startQuest', offer: state.questOffers[0].id, party: ['a1'], player: LOCAL_PLAYER }, detailedLibrary)
    expect(started.activeQuest!.event.setup).toBe('Fresh tracks lead off the road.')
    const picked = pick(started, 0)
    const outcome = picked.activeQuest!.outcome!
    expect(outcome[0]).toBe('You follow the tracks.')
    expect(outcome.at(-1)).toBe(`The road goes on toward ${started.activeQuest!.place}.`)
  })

  it('says when someone is badly hurt', () => {
    const state = fillQuestBoard({ ...createNewGame(0, 3), adventurers: [mira] }, detailedLibrary)
    const started = startQuest(state, { type: 'startQuest', offer: state.questOffers[0].id, party: ['a1'], player: LOCAL_PLAYER }, detailedLibrary)
    const hurt = { ...started, activeQuest: { ...started.activeQuest!, hp: { a1: 1 } } }
    expect(pick(hurt, 0).activeQuest!.outcome).toContain('Mira is badly hurt.')
  })
})


describe('reward and supply consequences', () => {
  const windfall = makeTestEvent({
    id: 'windfall',
    choices: [{ label: 'Loot', tags: ['greed'], chosen: [{ copper: 300 }, { gainSupplies: 'arrows', amount: 4 }] }],
  })
  const windfallLibrary = makeTestLibrary({ events: [windfall] })

  it('a choice can add copper to the quest’s reward and supplies to what the party carries', () => {
    const game = fillQuestBoard({ ...createNewGame(0, 3), adventurers: [mira, bram] }, windfallLibrary)
    const started = startQuest(game, { type: 'startQuest', offer: game.questOffers[0].id, party: ['a1'], player: LOCAL_PLAYER }, windfallLibrary)
    const before = started.activeQuest!
    const after = pick(started, 0).activeQuest!
    expect(after.reward.copper).toBe(before.reward.copper + 300)
    expect(after.supplies.arrows).toBe(before.supplies.arrows + 4)
    expect(after.outcome).toEqual(['The quest’s reward goes up by 300 copper.', 'The party gains 4 arrows.'])
  })
})
