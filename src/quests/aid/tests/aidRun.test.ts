/**
 * Playing an aid quest through the quest rules: its stops by the route's plan, the convoy
 * battles, the sea fights, and coming home (or failing).
 */
import { describe, expect, it } from 'vitest'
import { AID_STOP_PLANS } from '../../../config/aidQuests'
import { LOCAL_PLAYER } from '../../../core/actions'
import { applyAction } from '../../../core/applyAction'
import type { GameState } from '../../../core/gameState'
import { isCart } from '../../../battle/board/structures'
import { playBattle } from '../../../battle/tests/testBattlePlayer'
import { isAtSea } from '../../../port/captains'
import { portShip } from '../../../port/tests/testPort'
import { continueOn, pickAt, startWith } from '../../tests/testQuest'
import { library } from './testLibrary'
import { aidGame, aidOffer } from './testAid'
import { setUpAidStop } from '../aidStops'

/** The aid quest started from aidGame with Mira, on this route. */
const started = (route: 'ground' | 'naval' | 'both' = 'ground', game: GameState = aidGame(aidOffer(route))): GameState => {
  return startWith(game, ['a1'], library, 'aid1')
}

/** Picks the first choice at the event stop, then Continue. */
const pastEvent = (state: GameState): GameState => continueOn(pickAt(state, 0), library)

describe('an aid quest’s stops', () => {
  it('goes event, convoy battle, event, convoy battle on a ground route', () => {
    const first = started()
    expect(first.activeQuest!.stops).toBe(AID_STOP_PLANS.ground.length)
    expect(first.activeQuest!.battle).toBeNull()
    const convoy = pastEvent(first)
    const battle = convoy.activeQuest!.battle!
    expect(battle.units.filter(isCart)).toHaveLength(7)
    expect(battle.units.some((unit) => unit.id === 'a1')).toBe(true)
  })

  it('never meets an event for a boss', () => {
    for (let seed = 0; seed < 20; seed++) {
      const game = aidGame({ ...aidOffer(), seed })
      expect(started('ground', game).activeQuest!.event.piece).not.toBe('herald')
    }
  })

  it('goes to sea at a naval route’s second stop: a sea fight with the ships that sailed, and no grid battle', () => {
    const atSea = pastEvent(started('naval'))
    const quest = atSea.activeQuest!
    expect(quest.battle).toBeNull()
    const sea = quest.aid!.seaBattle!
    expect(sea.ships.filter((ship) => ship.side === 'player').map((ship) => ship.id)).toEqual(['s1', 's2'])
    expect(sea.ships.some((ship) => ship.side === 'enemy')).toBe(true)
  })
})

describe('setUpAidStop on the “both” route', () => {
  it('sails first, then guards the carts over land', () => {
    const state = started('both')
    const at = (stopsDone: number) => setUpAidStop({ ...state.activeQuest!, stopsDone }, state, library)
    expect(at(1).aid!.seaBattle).not.toBeNull()
    expect(at(2).aid!.seaBattle).not.toBeNull()
    expect(at(4).battle).not.toBeNull()
    expect(at(4).aid!.seaBattle).toBeNull()
    expect(at(3).battle).toBeNull()
  })
})

describe('an aid quest’s sea fight', () => {
  const atSea = () => pastEvent(started('naval'))

  it('takes the player’s orders through the rules', () => {
    const state = atSea()
    const after = applyAction(state, { type: 'aidSeaCommand', quest: state.activeQuest!.id, command: { kind: 'endTurn' }, player: LOCAL_PLAYER })
    expect(after.activeQuest!.aid!.seaBattle).not.toBe(state.activeQuest!.aid!.seaBattle)
    expect(after.activeQuest!.aid!.seaBattle!.turn).toBe(2)
  })

  it('takes no story choice while the sea fight is on', () => {
    const state = atSea()
    expect(pickAt(state, 0)).toBe(state)
  })

  it('sends a deck command that names the aid quest to its sea fight, which ignores it with no ship boarded', () => {
    const state = atSea()
    expect(applyAction(state, { type: 'endTurn', aidBoarding: state.activeQuest!.id, player: LOCAL_PLAYER })).toBe(state)
  })

  it('ignores orders for another quest', () => {
    const state = atSea()
    expect(applyAction(state, { type: 'aidSeaCommand', quest: 'q9', command: { kind: 'endTurn' }, player: LOCAL_PLAYER })).toBe(state)
  })

  it('keeps the ships’ captains at sea while they sail with the cargo', () => {
    const game = aidGame(aidOffer('naval'), 300, 300, [portShip('s1', 'transport', 3, 6, 'a2')])
    const sailing = started('naval', { ...game, adventurers: [...game.adventurers, { ...game.adventurers[0], id: 'a2', name: 'Vela' }] })
    expect(isAtSea(sailing, 'a2')).toBe(true)
  })
})

describe('coming home from an aid quest', () => {
  /** Plays the ground quest to the end: the first choice at each event, and each convoy battle with the test player. */
  const playGround = (state: GameState): GameState => {
    let current = state
    for (let guard = 0; guard < 20 && current.activeQuest; guard++) {
      current = continueOn(current.activeQuest.battle ? playBattle(current) : pickAt(current, 0), library)
    }
    return current
  }

  it('pays the reward and says what reached the kingdom, without counting as a boss win', () => {
    // Every seed's convoy battles have rolls, so look for one the strong party wins.
    for (let seed = 0; seed < 10; seed++) {
      const start = started('ground', aidGame({ ...aidOffer(), seed }))
      const end = playGround(start)
      if (!end.questResult!.cameHome) continue
      expect(end.questResult!.copper).toBe(start.activeQuest!.reward.copper)
      expect(end.questResult!.aidDelivered!.kingdom).toBe(start.activeQuest!.aid!.kingdom)
      expect(end.map.bossWins).toBe(start.map.bossWins)
      return
    }
    throw new Error('The party never came home')
  })

  it('fails, pays nothing and loses the cargo once a convoy battle is lost', () => {
    const atConvoy = pastEvent(started())
    const quest = atConvoy.activeQuest!
    // Every cart destroyed: the convoy battle is lost.
    const units = quest.battle!.units.map((unit) => (isCart(unit) ? { ...unit, hp: 0 } : unit))
    const lost = { ...atConvoy, activeQuest: { ...quest, battle: { ...quest.battle!, units } } }
    const ended = applyAction(lost, { type: 'endTurn', quest: quest.id, player: LOCAL_PLAYER })
    expect(ended.activeQuest!.aid!.lost).toBe(true)
    const home = continueOn(ended, library)
    expect(home.activeQuest).toBeNull()
    expect(home.questResult).toMatchObject({ cameHome: false, copper: 0, aidLost: true })
    expect(home.copper).toBe(atConvoy.copper)
    // The party's other supplies come back; the cargo doesn't.
    expect(home.map.supplies.food).toBe(200)
  })

  it('brings the ships back to port, won or lost', () => {
    const atSea = pastEvent(started('naval'))
    const quest = atSea.activeQuest!
    const failed = { ...atSea, activeQuest: { ...quest, aid: { ...quest.aid!, lost: true }, outcome: ['The aid is lost.'] } }
    const home = continueOn(failed, library)
    expect(home.port.ships.map((ship) => ship.id)).toEqual(['s1', 's2'])
  })
})
