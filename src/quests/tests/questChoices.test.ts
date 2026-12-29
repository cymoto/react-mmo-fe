import { describe, expect, it } from 'vitest'
import { maxHp } from '../../heroes/stats'
import { badlyHurtLines, choiceOddsAt } from '../questChoices'
import { makeTestEvent, makeTestLibrary } from '../story/tests/testStory'
import { makeTestContext } from '../story/tests/testContext'
import { bram, gameWith, mira, pickAt, rook, startAtEvent, startWith, youWith } from './testQuest'

const fork = makeTestEvent({
  id: 'fork',
  choices: [
    { label: 'Rest', tags: ['cautious'], chosen: ['{voters} rest on {path}.', { stat: 'STR', add: 2 }] },
    { label: 'Run', tags: ['bold'], chosen: [{ hurt: 3, to: 'party' }] },
    { label: 'Gamble', tags: ['risky'], chosen: [{ if: { chance: 0.25 }, then: ['Won.'], else: ['Lost.'] }] },
  ],
})
const library = makeTestLibrary({ events: [fork] })

/** A started quest whose first stop is the fork. */
const atFork = () => startAtEvent('fork', [mira, bram], library)

describe('pickChoice', () => {
  // The choice number is used to look up the event's list, so a number outside it must do nothing.
  it('does nothing for a choice number outside the list (below 0, past the end, between two, NaN)', () => {
    const state = atFork()
    for (const choice of [-1, 3, 1.5, Number.NaN]) expect(pickAt(state, choice)).toBe(state)
  })

  it('shows no odds for a choice number outside the list', () => {
    const state = atFork()
    for (const choice of [-1, 3, 1.5, Number.NaN]) expect(choiceOddsAt(state, choice)).toBeNull()
  })

  it('runs the choice: narration with blanks filled, and its effects', () => {
    const quest = pickAt(atFork(), 0).activeQuest!
    expect(quest.outcome).toEqual(['Mira and Bram rest on the road.', 'Mira and Bram feel stronger for the rest of the quest (+2 STR).'])
    expect(quest.statBonus).toEqual({ a1: { strength: 2 }, a2: { strength: 2 } })
  })

  it('changes party HP', () => {
    const quest = pickAt(atFork(), 1).activeQuest!
    expect(quest.hp.a1).toBe(maxHp(mira.stats, 1) - 3)
  })

  it('moves the quest’s dice on when the choice rolls', () => {
    const state = atFork()
    expect(pickAt(state, 2).activeQuest!.seed).not.toBe(state.activeQuest!.seed)
  })

  it('does nothing for a choice that isn’t there, or once a choice was already made', () => {
    const state = atFork()
    expect(pickAt(state, 5)).toBe(state)
    const picked = pickAt(state, 0)
    expect(pickAt(picked, 1)).toBe(picked)
  })

  it('leaves the state it was given unchanged', () => {
    const state = atFork()
    const before = structuredClone(state)
    pickAt(state, 1)
    expect(state).toEqual(before)
  })
})

describe('the outcome’s lines', () => {
  const tracks = makeTestEvent({
    id: 'tracks',
    setup: 'Fresh tracks lead off the road.',
    aftermath: 'The road goes on toward {place}.',
    choices: [{ label: 'Follow them', tags: ['bold'], chosen: ['You follow the tracks.'] }],
  })
  const tracksLibrary = makeTestLibrary({ events: [tracks] })
  const started = () => startWith(gameWith([mira], tracksLibrary), ['a1'], tracksLibrary)

  it('shows the setup line before the choices, and ends the outcome with the aftermath line', () => {
    const state = started()
    expect(state.activeQuest!.event.setup).toBe('Fresh tracks lead off the road.')
    const outcome = pickAt(state, 0).activeQuest!.outcome!
    expect(outcome[0]).toBe('You follow the tracks.')
    expect(outcome.at(-1)).toBe(`The road goes on toward ${state.activeQuest!.place}.`)
  })

  it('says who is badly hurt, between what the choice did and the aftermath', () => {
    const state = started()
    const hurt = { ...state, activeQuest: { ...state.activeQuest!, hp: { a1: 1 } } }
    expect(pickAt(hurt, 0).activeQuest!.outcome).toEqual(['You follow the tracks.', 'Mira is badly hurt.', `The road goes on toward ${state.activeQuest!.place}.`])
  })

  it('says the quest has failed when your own character has fallen, in place of the aftermath', () => {
    const state = startWith(youWith([mira], tracksLibrary), ['a1'], tracksLibrary)
    const quest = state.activeQuest!
    const fallen = { ...state, activeQuest: { ...quest, hp: { ...quest.hp, a3: 0 } } }
    expect(pickAt(fallen, 0).activeQuest!.outcome).toEqual(['You follow the tracks.', `${rook.name} has fallen. The quest has failed.`])
  })
})

describe('reward and supply consequences', () => {
  const windfall = makeTestEvent({
    id: 'windfall',
    choices: [{ label: 'Loot', tags: ['greed'], chosen: [{ copper: 300 }, { gainSupplies: 'arrows', amount: 4 }] }],
  })
  const windfallLibrary = makeTestLibrary({ events: [windfall] })

  it('a choice can add copper to the quest’s reward and supplies to what the party carries', () => {
    const started = startWith(gameWith([mira, bram], windfallLibrary), ['a1'], windfallLibrary)
    const before = started.activeQuest!
    const after = pickAt(started, 0).activeQuest!
    expect(after.reward.copper).toBe(before.reward.copper + 300)
    expect(after.supplies.arrows).toBe(before.supplies.arrows + 4)
    expect(after.outcome).toEqual(['The quest’s reward goes up by 300 copper.', 'The party gains 4 arrows.'])
  })
})

describe('badlyHurtLines', () => {
  const state = gameWith([mira, bram], library)
  const full = maxHp(mira.stats, 1)

  it('names each member at a quarter of their HP or less', () => {
    const run = { ...makeTestContext([mira, bram]).run, hp: { a1: Math.floor(full / 4), a2: full } }
    expect(badlyHurtLines(run, state)).toEqual(['Mira is badly hurt.'])
  })

  it('says nothing for someone above a quarter, or someone who has fallen', () => {
    const run = { ...makeTestContext([mira, bram]).run, hp: { a1: Math.floor(full / 4) + 1, a2: 0 } }
    expect(badlyHurtLines(run, state)).toEqual([])
  })
})

describe('choiceOddsAt', () => {
  it('gives the chance of a choice that rolls, and null for one that always goes the same way', () => {
    const state = atFork()
    expect(choiceOddsAt(state, 2)).toEqual({ chance: 0.25 })
    expect(choiceOddsAt(state, 0)).toBeNull()
  })

  it('is null for a choice that isn’t there, or with no quest under way', () => {
    expect(choiceOddsAt(atFork(), 9)).toBeNull()
    expect(choiceOddsAt(gameWith([mira], library), 0)).toBeNull()
  })

  it('changes nothing in the game', () => {
    const state = atFork()
    const before = structuredClone(state)
    choiceOddsAt(state, 2)
    expect(state).toEqual(before)
  })
})
