/**
 * A scouting party coming home (n): when its time is up, one seeded roll against its chance says how
 * it went. A success brings 75% of the card's haul and full experience, a close call (missed by 15
 * points or less) 35% and half, a failure nothing, and its heroes are worn out for 30 minutes.
 * The supplies they didn't need come back whatever happened, and a letter tells the player.
 */
import { describe, expect, it } from 'vitest'
import { applyAction } from '../../../../core/applyAction'
import { LOCAL_PLAYER } from '../../../../core/actions'
import type { GameState } from '../../../../core/gameState'
import { findAdventurer } from '../../../../heroes/adventurers'
import { addExperience } from '../../../../heroes/levels'
import { EXPEDITION_KIND } from '../../../kinds/questKinds'
import { expeditionHaul } from '../../expeditionBoard'
import { isScoutingLetter } from '../../../../mail/scoutingLetters'
import { isHeroBusyScouting, scoutingBusyReason, scoutingPartiesAway, scoutingPartiesOf } from '../scoutingBusy'
import { scoutingOutcome, scoutingRoll } from '../scoutingReturn'
import type { ScoutingParty } from '../scoutingTypes'
import { ARROWS_CARD, COPPER_CARD, archer, minutes, scoutingGame, sendParty, swordsman, tickAt } from './testScouting'

/** The game with its one scouting party's chance set so the roll gives this outcome. */
const rigged = (state: GameState, outcome: 'success' | 'closeCall' | 'failure'): GameState => {
  const party = scoutingPartiesOf(state)[0]
  const roll = scoutingRoll(party)
  const chance = { success: roll + 0.01, closeCall: roll - 0.05, failure: roll - 0.5 }[outcome]
  return { ...state, scoutingParties: [{ ...party, chance }] }
}

/** Mira and Bram sent on the arrows card with 15 arrows, 20 food and no medicine (enough is 15 arrows, 12 food, 6 medicine). */
const sentOut = (): GameState => sendParty(scoutingGame(), [archer.id, swordsman.id], { arrows: 15, food: 20 })

/** The scouting letters in the inbox. */
const scoutingLetters = (state: GameState) => state.mail.letters.filter(isScoutingLetter)

describe('the roll', () => {
  it('is a success under the chance, a close call up to 15 points over, and a failure past that', () => {
    const party: ScoutingParty = scoutingPartiesOf(sentOut())[0]
    const roll = scoutingRoll(party)
    expect(scoutingOutcome({ ...party, chance: roll + 0.01 })).toBe('success')
    expect(scoutingOutcome({ ...party, chance: roll - 0.14 })).toBe('closeCall')
    expect(scoutingOutcome({ ...party, chance: roll - 0.16 })).toBe('failure')
  })

  it('is the same every time for the same party (seeded)', () => {
    const party = scoutingPartiesOf(sentOut())[0]
    expect(scoutingRoll(party)).toBe(scoutingRoll({ ...party }))
  })
})

describe('coming home', () => {
  it('stays away until 10 minutes a stop have gone by', () => {
    const early = tickAt(rigged(sentOut(), 'success'), minutes(29))
    expect(scoutingPartiesAway(early)).toHaveLength(1)
    expect(isHeroBusyScouting(early, archer.id)).toBe(true)
    expect(scoutingBusyReason(early, archer.id)).toBe('Scouting')
  })

  it('a success: 75% of the haul to the store, full experience, the spare supplies back, and they’re free', () => {
    const before = rigged(sentOut(), 'success')
    const home = tickAt(before, minutes(30))
    const haul = Math.round(expeditionHaul(ARROWS_CARD) * 0.75)
    // 15 arrows went and all were needed; 20 food went and 12 were needed; no medicine went.
    expect(home.map.supplies.arrows).toBe(before.map.supplies.arrows + haul)
    expect(home.map.supplies.food).toBe(before.map.supplies.food + 8)
    const experience = ARROWS_CARD.stops * EXPEDITION_KIND.experiencePerStop
    expect(findAdventurer(home.adventurers, archer.id)).toEqual(addExperience(archer, experience))
    expect(scoutingPartiesOf(home)).toEqual([])
    expect(isHeroBusyScouting(home, archer.id)).toBe(false)
  })

  it('a copper haul goes to your money', () => {
    const before = rigged(sendParty(scoutingGame(), [archer.id], {}, 'copper'), 'success')
    const home = tickAt(before, minutes(40))
    const haul = Math.round(expeditionHaul(COPPER_CARD) * 0.75)
    expect(home.copper - before.copper).toBeGreaterThanOrEqual(BigInt(haul))
  })

  it('a close call: 35% of the haul and half the experience', () => {
    const before = rigged(sentOut(), 'closeCall')
    const home = tickAt(before, minutes(30))
    expect(home.map.supplies.arrows).toBe(before.map.supplies.arrows + Math.round(expeditionHaul(ARROWS_CARD) * 0.35))
    const experience = Math.round(ARROWS_CARD.stops * EXPEDITION_KIND.experiencePerStop * 0.5)
    expect(findAdventurer(home.adventurers, swordsman.id)).toEqual(addExperience(swordsman, experience))
    expect(scoutingPartiesOf(home)).toEqual([])
  })

  it('a failure: nothing comes home but the spare supplies, nobody dies, and they’re worn out for 30 minutes', () => {
    const before = rigged(sentOut(), 'failure')
    const home = tickAt(before, minutes(30))
    expect(home.map.supplies.arrows).toBe(before.map.supplies.arrows)
    expect(home.map.supplies.food).toBe(before.map.supplies.food + 8)
    expect(findAdventurer(home.adventurers, archer.id)).toEqual(archer)
    expect(home.adventurers).toHaveLength(before.adventurers.length)
    expect(scoutingPartiesAway(home)).toEqual([])
    expect(isHeroBusyScouting(home, archer.id)).toBe(true)
    expect(scoutingBusyReason(home, archer.id)).toBe('Worn out')
    const rested = tickAt(home, minutes(60))
    expect(isHeroBusyScouting(rested, archer.id)).toBe(false)
    expect(scoutingPartiesOf(rested)).toEqual([])
  })

  it('counts the time the game was closed: opening it again brings them home (and rested)', () => {
    const reopened = applyAction(rigged(sentOut(), 'failure'), { type: 'resume', now: minutes(120), player: LOCAL_PLAYER })
    expect(scoutingPartiesOf(reopened)).toEqual([])
    expect(scoutingLetters(reopened)).toHaveLength(1)
  })
})

describe('the letter', () => {
  it('names the heroes, how it went, what came home, and the place’s own line', () => {
    const home = tickAt(rigged(sentOut(), 'success'), minutes(30))
    const [letter] = scoutingLetters(home)
    const text = [letter.title, ...letter.lines].join(' ')
    expect(letter.read).toBe(false)
    expect(letter.outcome).toBe('success')
    expect(text).toContain('Mira')
    expect(text).toContain('Bram')
    expect(text).toContain(EXPEDITION_KIND.resources.arrows.title)
    expect(text).toContain(EXPEDITION_KIND.resources.arrows.scoutingLine)
    expect(text).toContain(`${Math.round(expeditionHaul(ARROWS_CARD) * 0.75)} Arrows`)
  })

  it('says a failed party came home with nothing and is worn out', () => {
    const [letter] = scoutingLetters(tickAt(rigged(sentOut(), 'failure'), minutes(30)))
    expect(letter.outcome).toBe('failure')
    expect(letter.lines.join(' ')).toContain('worn out')
  })
})
