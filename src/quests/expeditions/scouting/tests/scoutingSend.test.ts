/**
 * Sending a scouting party (n): 1 to 8 heroes, never your own character, no ship's captain, nobody
 * already away; up to 3 parties out at once, even while a quest is under way. The card leaves the
 * board (a new one is rolled), and the party takes the supplies picked, only the kinds it can use.
 */
import { describe, expect, it } from 'vitest'
import type { GameState } from '../../../../core/gameState'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'
import { portShip } from '../../../../port/tests/testPort'
import type { ActiveQuest } from '../../../activeQuest'
import { expeditionHaul, offerFor } from '../../expeditionBoard'
import { canSendScoutingParty } from '../scoutingSend'
import { scoutingChance } from '../scoutingChance'
import { scoutingPartiesAway } from '../scoutingBusy'
import { ARROWS_CARD, archer, caster, minutes, scoutingGame, sendParty, swordsman, withScoutingParty, you } from './testScouting'

/** The game with a quest under way that took these heroes (only the party matters here). */
const onAQuest = (state: GameState, party: string[]): GameState => {
  return { ...state, activeQuest: { id: 'q1', party } as unknown as ActiveQuest }
}

describe('who can be sent', () => {
  const game = scoutingGame()

  it('lets 1 to 8 hired heroes go', () => {
    expect(canSendScoutingParty(game, 'arrows', [archer.id])).toEqual({ ok: true })
    expect(canSendScoutingParty(game, 'arrows', [archer.id, swordsman.id, caster.id])).toEqual({ ok: true })
  })

  it('needs a card for the resource', () => {
    const empty = { ...game, expeditionBoard: { offers: [], rolled: 7 } }
    expect(canSendScoutingParty(empty, 'arrows', [archer.id])).toMatchObject({ ok: false })
  })

  it('needs at least 1 hero and at most 8', () => {
    expect(canSendScoutingParty(game, 'arrows', [])).toMatchObject({ ok: false })
    const nine = Array.from({ length: 9 }, (_, index) => makeTestAdventurer({ id: `h${index}` }))
    expect(canSendScoutingParty(scoutingGame(nine), 'arrows', nine.map((hero) => hero.id))).toMatchObject({ ok: false })
    expect(canSendScoutingParty(scoutingGame(nine), 'arrows', nine.slice(0, 8).map((hero) => hero.id))).toEqual({ ok: true })
  })

  it('never takes your own character, anyone twice, or anyone not hired', () => {
    expect(canSendScoutingParty(game, 'arrows', [you.id])).toEqual({ ok: false, reason: 'You can’t go with a scouting party' })
    expect(canSendScoutingParty(game, 'arrows', [archer.id, archer.id])).toMatchObject({ ok: false })
    expect(canSendScoutingParty(game, 'arrows', ['nobody'])).toMatchObject({ ok: false })
  })

  it('never takes a ship’s captain', () => {
    const withCaptain = { ...game, port: { ...game.port, ships: [portShip('s1', 'escort', 6, 4, archer.id)] } }
    expect(canSendScoutingParty(withCaptain, 'arrows', [archer.id])).toMatchObject({ ok: false, reason: expect.stringContaining('Captain') })
  })

  it('never takes a hero away on the quest under way, but can go while it’s on', () => {
    expect(canSendScoutingParty(onAQuest(game, [you.id, archer.id]), 'arrows', [archer.id])).toEqual({ ok: false, reason: 'Away on a quest' })
    expect(canSendScoutingParty(onAQuest(game, [you.id, archer.id]), 'arrows', [swordsman.id])).toEqual({ ok: true })
  })

  it('never takes a hero already out scouting', () => {
    const sent = sendParty(game, [archer.id])
    expect(canSendScoutingParty(sent, 'copper', [archer.id])).toEqual({ ok: false, reason: 'Away scouting' })
  })

  it('lets only 3 parties out at once', () => {
    const two = sendParty(sendParty(game, [archer.id]), [swordsman.id], {}, 'copper')
    expect(canSendScoutingParty(two, 'arrows', [caster.id])).toEqual({ ok: true })
    const three = withScoutingParty(two, [caster.id])
    expect(scoutingPartiesAway(three)).toHaveLength(3)
    const fourth = makeTestAdventurer({ id: 'a4', name: 'Tam' })
    const withFourth = { ...three, adventurers: [...three.adventurers, fourth] }
    expect(canSendScoutingParty(withFourth, 'arrows', [fourth.id])).toEqual({ ok: false, reason: '3 scouting parties are already out' })
  })
})

describe('sending a party', () => {
  const game = scoutingGame()

  it('sets off with the card’s risk, stops and haul, and is back after 10 minutes a stop', () => {
    const sent = sendParty({ ...game, lastTickAt: minutes(5) }, [archer.id, swordsman.id], { arrows: 15 })
    const [party] = scoutingPartiesAway(sent)
    expect(party).toMatchObject({
      resource: 'arrows',
      risk: ARROWS_CARD.risk,
      stops: ARROWS_CARD.stops,
      haul: expeditionHaul(ARROWS_CARD),
      party: [archer.id, swordsman.id],
      startedAt: minutes(5),
      returnsAt: minutes(5 + 30),
    })
    expect(party.chance).toBeCloseTo(scoutingChance(game, { resource: 'arrows', party: [archer.id, swordsman.id] }, { arrows: 15 }))
  })

  it('takes the card off the board and rolls a new one for its resource, like a trip you lead', () => {
    const sent = sendParty(game, [archer.id])
    expect(offerFor(sent, 'arrows')).not.toEqual(ARROWS_CARD)
    expect(sent.expeditionBoard!.rolled).toBe(8)
    expect(offerFor(sent, 'copper')).toEqual(offerFor(game, 'copper'))
  })

  it('takes only the kinds it can use, whole, and no more than the store has', () => {
    const low = { ...game, map: { ...game.map, supplies: { ...game.map.supplies, arrows: 10 } } }
    const sent = sendParty(low, [archer.id], { arrows: 40, crystals: 50, food: 2.7, medicine: -3 })
    expect(scoutingPartiesAway(sent)[0].supplies).toEqual({ arrows: 10, food: 2 })
    expect(sent.map.supplies).toMatchObject({ arrows: 0, crystals: 500, food: 498, medicine: 500 })
  })

  it('changes nothing when the party can’t go', () => {
    expect(sendParty(game, [you.id], { arrows: 10 })).toBe(game)
  })
})
