import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import { maxHp } from '../../heroes/stats'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { emptySupplies } from '../../map/resources'
import { MAX_PARTY } from '../questRun'
import { isValidParty, questAtTheGate, startQuest } from '../questStart'
import { emptyNextFight } from '../story/context'
import { makeTestEvent, makeTestLibrary } from '../story/tests/testStory'
import { bram, gameWith, mira, rook, startWith, youWith } from './testQuest'
import { withScoutingParty } from '../expeditions/scouting/tests/testScouting'

const fork = makeTestEvent({ id: 'fork', choices: [{ label: 'Rest', tags: ['cautious'], chosen: ['You rest.'] }] })
const wolves = makeTestEvent({ id: 'wolves', title: 'Wolves', choices: [{ label: 'Fight', tags: ['brave'], chosen: ['Grr.'] }] })
const library = makeTestLibrary({ events: [fork, wolves] })

const readyGame = () => gameWith([mira, bram], library)

describe('startQuest', () => {
  it('starts the quest with the party at full HP and the first stop ready', () => {
    const state = readyGame()
    const offer = state.questOffers[0]
    const quest = startWith(state, ['a1', 'a2'], library).activeQuest!
    expect(quest.id).toBe(offer.id)
    expect(quest.party).toEqual(['a1', 'a2'])
    expect(quest.hp).toEqual({ a1: maxHp(mira.stats, 1), a2: maxHp(bram.stats, 1) })
    expect(quest.stopsDone).toBe(0)
    expect(quest.outcome).toBeNull()
    expect(['fork', 'wolves']).toContain(quest.event.piece)
  })

  it('takes the quest off the board and hides the last quest’s result', () => {
    const fresh = readyGame()
    expect(startWith(fresh, ['a1', 'a2'], library).questOffers.map((o) => o.id)).not.toContain(fresh.questOffers[0].id)
    const state = { ...readyGame(), questResult: { name: 'old', cameHome: true, copper: 1, experience: 1, loot: null, helpedVillage: null, clearedCamp: null, fallenHero: null } }
    expect(startWith(state, ['a1'], library).questResult).toBeNull()
  })

  // (Every kind of party it turns away is checked under isValidParty below.)
  it('does nothing with a party that isn’t valid, like an empty one', () => {
    const state = readyGame()
    expect(startWith(state, [], library)).toBe(state)
  })

  it('does nothing while another quest is under way, or for a quest that isn’t on the board', () => {
    const onQuest = startWith(readyGame(), ['a1', 'a2'], library)
    expect(startWith(onQuest, ['a1', 'a2'], library)).toBe(onQuest)
    const state = readyGame()
    expect(startQuest(state, { type: 'startQuest', offer: 'q99', party: ['a1'], player: LOCAL_PLAYER }, library)).toBe(state)
  })
})

describe('isValidParty', () => {
  const state = gameWith([mira, bram], library)

  it('takes 1 up to MAX_PARTY different hired adventurers', () => {
    expect(isValidParty(state, ['a1'])).toBe(true)
    expect(isValidParty(state, ['a2', 'a1'])).toBe(true)
  })

  it('refuses an empty party, someone twice, someone who isn’t hired, or a party bigger than MAX_PARTY', () => {
    expect(isValidParty(state, [])).toBe(false)
    expect(isValidParty(state, ['a1', 'a1'])).toBe(false)
    expect(isValidParty(state, ['a1', 'a3'])).toBe(false)
    const many = Array.from({ length: MAX_PARTY + 1 }, (_, i) => makeTestAdventurer({ id: `a${i + 1}` }))
    const crowded = gameWith(many, library)
    expect(isValidParty(crowded, many.slice(0, MAX_PARTY).map((a) => a.id))).toBe(true)
    expect(isValidParty(crowded, many.map((a) => a.id))).toBe(false)
  })

  it('refuses a hero away with a scouting party, or worn out from a failed one (n), for quests and expeditions alike', () => {
    expect(isValidParty(withScoutingParty(state, ['a1']), ['a1'])).toBe(false)
    expect(isValidParty(withScoutingParty(state, ['a1']), ['a2'])).toBe(true)
    const wornOut = withScoutingParty({ ...state, lastTickAt: 1_000 }, ['a1'], 5_000)
    expect(isValidParty(wornOut, ['a1'])).toBe(false)
    expect(isValidParty({ ...wornOut, lastTickAt: 5_000 }, ['a1'])).toBe(true)
  })
})

describe('questAtTheGate', () => {
  it('copies the offer, sets everyone to full HP and starts with nothing met or noted', () => {
    const state = gameWith([mira, bram], library)
    const offer = state.questOffers[0]
    const supplies = { ...emptySupplies(), arrows: 3 }
    const quest = questAtTheGate(state, offer, ['a2'], supplies)
    expect(quest).toMatchObject({ id: offer.id, name: offer.name, villain: offer.villain, place: offer.place, stops: offer.stops, seed: offer.seed })
    expect(quest.reward).toEqual(offer.reward)
    expect(quest.hp).toEqual({ a2: maxHp(bram.stats, 1) })
    expect(quest).toMatchObject({ stopsDone: 0, statBonus: {}, tags: [], usedGroups: [], lastLocation: null, battle: null, outcome: null })
    expect(quest.nextFight).toEqual(emptyNextFight())
    expect(quest.supplies).toEqual(supplies)
  })

  it("carries the offer's challenge rating, which sets how tough the enemies are", () => {
    const state = gameWith([mira, bram], library)
    const offer = { ...state.questOffers[0], challengeRating: 3 }
    expect(questAtTheGate(state, offer, ['a2'], emptySupplies()).challengeRating).toBe(3)
  })
})

describe('your own character on a quest', () => {
  const withYou = () => youWith([mira, bram], library)

  it('always goes, first in the party, on top of the heroes picked', () => {
    const quest = startWith(withYou(), ['a1', 'a2'], library).activeQuest!
    expect(quest.party).toEqual(['a3', 'a1', 'a2'])
    expect(quest.hp.a3).toBe(maxHp(rook.stats, 1))
  })

  it('can go alone, with nobody else picked', () => {
    expect(startWith(withYou(), [], library).activeQuest!.party).toEqual(['a3'])
  })

  it('goes only once when picked as well', () => {
    expect(startWith(withYou(), ['a3', 'a1'], library).activeQuest!.party).toEqual(['a3', 'a1'])
  })

  it('doesn’t count against the most heroes a party can take', () => {
    const others = Array.from({ length: MAX_PARTY + 1 }, (_, i) => makeTestAdventurer({ id: `h${i + 1}` }))
    const crowded = youWith(others, library)
    const full = others.slice(0, MAX_PARTY).map((a) => a.id)
    expect(startWith(crowded, full, library).activeQuest!.party).toEqual(['a3', ...full])
    expect(startWith(crowded, others.map((a) => a.id), library)).toBe(crowded)
  })
})
