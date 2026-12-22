import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { FOLLOW_UP_BOOST, followUpBoost, groupOf, pickEvent, pickWeightOf, villainFit, VILLAIN_FIT_BOOST } from '../pickEvent'
import { makeTestEvent } from './testStory'

describe('groupOf', () => {
  it('is the twin group when the event has one, else its own id', () => {
    expect(groupOf(makeTestEvent({ id: 'beggar_thief', twin: 'beggar' }))).toBe('beggar')
    expect(groupOf(makeTestEvent({ id: 'wolves' }))).toBe('wolves')
  })
})

describe('villainFit', () => {
  it('boosts an event that shares a tag, or a needed location tag, with the villain', () => {
    expect(villainFit(makeTestEvent({ tags: ['undead'] }), ['undead', 'holy'])).toBe(VILLAIN_FIT_BOOST)
    expect(villainFit(makeTestEvent({ needs: ['sea'] }), ['undead', 'sea'])).toBe(VILLAIN_FIT_BOOST)
  })

  it('is 1 for an event that shares nothing', () => {
    expect(villainFit(makeTestEvent({ tags: ['beast'] }), ['undead'])).toBe(1)
  })
})

describe('pickEvent', () => {
  const wolves = makeTestEvent({ id: 'wolves' })
  const beggar = makeTestEvent({ id: 'beggar', twin: 'beggar' })
  const beggarThief = makeTestEvent({ id: 'beggar_thief', twin: 'beggar' })

  it('never picks an event whose group was already used this quest', () => {
    for (let seed = 0; seed < 30; seed++) {
      const picked = pickEvent([wolves, beggar, beggarThief], ['beggar'], [], new SeededDice(seed))
      expect(picked?.id).toBe('wolves')
    }
  })

  it('never picks an event with weight 0', () => {
    const off = makeTestEvent({ id: 'off', weight: 0 })
    for (let seed = 0; seed < 30; seed++) {
      expect(pickEvent([off, wolves], [], [], new SeededDice(seed))?.id).toBe('wolves')
    }
  })

  it('gives undefined when every event was used', () => {
    expect(pickEvent([wolves], ['wolves'], [], new SeededDice(1))).toBeUndefined()
  })

  it('picks events that fit the villain more often', () => {
    const undead = makeTestEvent({ id: 'undead', tags: ['undead'] })
    const dice = new SeededDice(3)
    let undeadPicks = 0
    for (let i = 0; i < 1000; i++) {
      if (pickEvent([undead, wolves], [], ['undead'], dice)?.id === 'undead') undeadPicks++
    }
    // With a boost of 3 it should come up about 750 times in 1000.
    expect(undeadPicks).toBeGreaterThan(650)
  })
})

describe('follow-up events', () => {
  it('an event that needs a tag an earlier choice gave (like the wolves you fed coming back) is much likelier', () => {
    const followUp = makeTestEvent({ id: 'wolves_return', requires: { hasTag: 'wolf_friends' } })
    expect(followUpBoost(followUp)).toBe(FOLLOW_UP_BOOST)
    expect(followUpBoost(makeTestEvent({ id: 'wolves' }))).toBe(1)
    let picked = 0
    for (let seed = 0; seed < 200; seed++) {
      if (pickEvent([followUp, makeTestEvent({ id: 'a' }), makeTestEvent({ id: 'b' })], [], [], new SeededDice(seed))?.id === 'wolves_return') picked++
    }
    expect(picked).toBeGreaterThan(100)
  })
})


describe('pickWeightOf', () => {
  it('is the weight times the villain boost times the follow-up boost', () => {
    const plain = makeTestEvent({ weight: 2 })
    const villainous = makeTestEvent({ weight: 2, tags: ['undead'] })
    const followUp = makeTestEvent({ weight: 2, tags: ['undead'], requires: { hasTag: 'fed_wolves' } })
    expect(pickWeightOf(plain, ['undead'])).toBe(2)
    expect(pickWeightOf(villainous, ['undead'])).toBe(2 * VILLAIN_FIT_BOOST)
    expect(pickWeightOf(followUp, ['undead'])).toBe(2 * VILLAIN_FIT_BOOST * FOLLOW_UP_BOOST)
  })
})
