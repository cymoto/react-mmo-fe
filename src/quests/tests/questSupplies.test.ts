import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { createNewGame, type GameState } from '../../core/gameState'
import { emptySupplies } from '../../map/resources'
import { returnSupplies, takeSuppliesForQuest } from '../questSupplies'

const START = 1_766_282_400_000

const gameWithSupplies = (): GameState => {
  const game = createNewGame(START, 3)
  return { ...game, map: { ...game.map, supplies: { gunpowder: 4, arrows: 10, reverence: 2, crystals: 6, food: 0, medicine: 0 } } }
}

describe('quest supplies', () => {
  it('a quest takes all the kingdom’s supplies with it', () => {
    const { state, supplies } = takeSuppliesForQuest(gameWithSupplies())
    expect(supplies).toEqual({ gunpowder: 4, arrows: 10, reverence: 2, crystals: 6, food: 0, medicine: 0 })
    expect(state.map.supplies).toEqual(emptySupplies())
  })

  it('what wasn’t used comes back to the kingdom, on top of anything that arrived meanwhile', () => {
    const game = { ...gameWithSupplies(), map: { ...gameWithSupplies().map, supplies: { ...emptySupplies(), arrows: 1 } } }
    const after = returnSupplies(game, { gunpowder: 1, arrows: 3, reverence: 0, crystals: 2, food: 0, medicine: 0 })
    expect(after.map.supplies).toEqual({ gunpowder: 1, arrows: 4, reverence: 0, crystals: 2, food: 0, medicine: 0 })
  })

  it('starting a quest puts the supplies on it', () => {
    const ticked = applyAction(gameWithSupplies(), { type: 'tick', now: START + 1000, player: LOCAL_PLAYER })
    const hired = { ...ticked, adventurers: [ticked.recruits[0]] }
    const started = applyAction(hired, { type: 'startQuest', offer: hired.questOffers[0].id, party: [hired.adventurers[0].id], player: LOCAL_PLAYER })
    expect(started.activeQuest?.supplies).toEqual({ gunpowder: 4, arrows: 10, reverence: 2, crystals: 6, food: 0, medicine: 0 })
    expect(started.map.supplies).toEqual(emptySupplies())
  })
})
