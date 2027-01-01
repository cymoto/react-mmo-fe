/**
 * Giving up a battle (n: "battles should have a give up button to just lose"), in every kind of
 * battle the game keeps: a quest's battle, an expedition's fight, a unique hero quest's set battle,
 * an aid quest's convoy battle, a garrison fight from the Mail (an ambush or a raid defense), a
 * naval fight (pirates at sea, or a port raid), a naval fight's fight on deck, and an aid quest's
 * sea fight. Each time, giving up must give exactly the state that losing the battle would
 * (the same loss rules run, with no extra penalty), and it's refused outside your own turn.
 */
import { describe, expect, it } from 'vitest'
import type { PendingParry } from '../../battle/attacks/parry'
import type { Battle } from '../../battle/battleState'
import { withNavalFightLetter } from '../../mail/navalFightLetters'
import { emptyResources } from '../../map/resources'
import { runFightCommand } from '../../map/raids/fightBattles'
import { gameWithAmbush, gameWithDefense } from '../../map/tests/testFights'
import { makeTestBattle as makeDeckBattle } from '../../battle/tests/testBattle'
import { giveUpAtSea } from '../../naval/giveUp'
import type { NavalBattle } from '../../naval/navalBattle'
import type { FleetShip } from '../../naval/fleets/fleetBattles'
import { finishNavalFight } from '../../port/raids/navalFightOutcome'
import { boardingFightCommand } from '../../port/raids/navalFightBattles'
import type { NavalFight } from '../../port/raids/navalFights'
import { hours } from '../../port/port'
import { gameWithPort, portShip } from '../../port/tests/testPort'
import { frozenTrip, newTradeTrip } from '../../port/tradeTrips'
import { afterSeaFight } from '../../quests/aid/aidSea'
import { aidGame, aidOffer } from '../../quests/aid/tests/testAid'
import { library as aidLibrary } from '../../quests/aid/tests/testLibrary'
import { runBattleCommand } from '../../quests/battleStop'
import { returnSupplies } from '../../quests/questSupplies'
import { makeTestEvent, makeTestLibrary } from '../../quests/story/tests/testStory'
import type { StoryLibrary } from '../../quests/story/types'
import { continueOn, gameWith, mira, bram, pickAt, startWith, youWith } from '../../quests/tests/testQuest'
import { startExpedition } from '../../quests/expeditions/expeditionStart'
import { advance, continueAfterBattle, readyGame, startTest } from '../../uniqueHeroes/quests/tests/testUniqueQuest'
import { LOCAL_PLAYER, type Action, type BattleTarget } from '../actions'
import { applyAction } from '../applyAction'
import type { GameState } from '../gameState'

/** The arrow game waiting for an answer: the enemy turn is paused halfway, so it isn't your turn. */
const parry: PendingParry = { attackerId: 'e1', targetId: 'a1', arrows: ['up'], enemiesLeft: [], slow: false, shielded: false }

/** The give up action for the battle `target` names. */
const giveUp = (target: BattleTarget): Action => ({ type: 'giveUpBattle', ...target, player: LOCAL_PLAYER })

/** A battle command that only marks the battle lost: the way any command that loses it ends it. */
const lose = (battle: Battle): Battle => ({ ...battle, result: 'lost' })

/** The quest under way with its battle changed by `change` (for a battle that isn't your turn). */
const withQuestBattle = (state: GameState, change: (battle: Battle) => Battle): GameState => {
  return { ...state, activeQuest: { ...state.activeQuest!, battle: change(state.activeQuest!.battle!) } }
}

/** Checks one quest-kept battle: giving up = losing it, and no give up while the parry game waits. */
const checkQuestBattle = (state: GameState) => {
  const quest = { quest: state.activeQuest!.id }
  const gaveUp = applyAction(state, giveUp(quest))
  expect(gaveUp.activeQuest!.battle!.result).toBe('lost')
  expect(gaveUp).toEqual(runBattleCommand(state, quest.quest, lose))
  const waiting = withQuestBattle(state, (battle) => ({ ...battle, parry }))
  expect(applyAction(waiting, giveUp(quest))).toBe(waiting)
  // Once it's over there's nothing to give up.
  expect(applyAction(gaveUp, giveUp(quest))).toBe(gaveUp)
}

describe('giving up a quest’s battle', () => {
  const library = makeTestLibrary({ events: [makeTestEvent({ id: 'road' })], villainTags: { 'the Bone Abbot': ['undead'] } })
  const atTheBattle = (): GameState => {
    let state = startWith(gameWith([mira, bram], library), ['a1', 'a2'], library)
    while (!state.activeQuest!.battle) state = continueOn(pickAt(state, 0), library)
    return state
  }

  it('loses it just as a lost fight would, and only on your own turn', () => {
    const state = atTheBattle()
    checkQuestBattle(state)
    expect(applyAction(state, giveUp({ quest: state.activeQuest!.id })).activeQuest!.outcome).toEqual(['You gave up against the Bone Abbot.'])
  })

  it('then fails the quest: nothing is paid, and the unused supplies come home', () => {
    const state = atTheBattle()
    const gaveUp = applyAction(state, giveUp({ quest: state.activeQuest!.id }))
    const home = continueOn(gaveUp, library)
    expect(home.activeQuest).toBeNull()
    expect(home.questResult).toMatchObject({ cameHome: false, copper: 0, experience: 0, loot: null, gaveUp: true })
    expect(home.copper).toEqual(state.copper)
    expect(home.map.supplies).toEqual(returnSupplies(state, gaveUp.activeQuest!.supplies).map.supplies)
  })
})

// --- Other battles a quest keeps: they give up just as a quest's battle does ---

const cave = makeTestEvent({ id: 'cave', kind: 'discovery', site: [{ inside: 'ghosts' }], choices: [{ label: 'Go in', chosen: [{ battle: 'site' }] }] })
const caveLibrary: StoryLibrary = makeTestLibrary({ events: [cave] })

/** An expedition to a site with ghosts inside, in the fight there. */
const inAnExpeditionFight = (): GameState => {
  const game = youWith([mira], caveLibrary)
  const ready = { ...game, expeditionBoard: { offers: [{ resource: 'arrows' as const, risk: 'low' as const, stops: 3, seed: 7 }], rolled: 7 } }
  const started = startExpedition(ready, { type: 'startExpedition', resource: 'arrows', party: [mira.id], player: LOCAL_PLAYER }, caveLibrary)
  return continueOn(pickAt(started, 0), caveLibrary)
}

/** The test unique hero quest, at its set battle. */
const inAUniqueSetBattle = (): GameState => advance(startTest(readyGame()), 0)

/** An aid quest by land, at its convoy battle. */
const inAnAidConvoyBattle = (): GameState => {
  const started = startWith(aidGame(aidOffer('ground')), ['a1'], aidLibrary, 'aid1')
  return continueOn(pickAt(started, 0), aidLibrary)
}

describe('giving up another battle a quest keeps', () => {
  it.each([
    ['an expedition’s fight', inAnExpeditionFight, (state: GameState) => state.activeQuest!.expedition],
    ['a unique hero quest’s set battle', inAUniqueSetBattle, (state: GameState) => state.activeQuest!.unique],
    ['an aid quest’s convoy battle', inAnAidConvoyBattle, (state: GameState) => state.activeQuest!.aid],
  ])('%s: loses it just as a lost fight would, and only on your own turn', (_name, setUp, kindOfQuest) => {
    const state = setUp()
    // Make sure the set up reached the right kind of quest.
    expect(kindOfQuest(state)).toBeTruthy()
    checkQuestBattle(state)
  })

  it('a unique hero quest then fails, as a lost set battle does, and the result says you gave up', () => {
    const state = inAUniqueSetBattle()
    const home = continueAfterBattle(applyAction(state, giveUp({ quest: state.activeQuest!.id })))
    expect(home.activeQuest).toBeNull()
    expect(home.questResult).toMatchObject({ cameHome: false, copper: 0, fallenHero: null, gaveUp: true })
  })
})

describe('giving up a garrison fight from the Mail', () => {
  const started = (game: GameState) => applyAction(game, { type: 'startFight', fight: 'f1', player: LOCAL_PLAYER })

  for (const [kind, game] of [['an ambushed convoy', gameWithAmbush], ['a raid defense', gameWithDefense]] as const) {
    it(`${kind}: loses it just as a lost fight would, and only on your own turn`, () => {
      const state = started(game())
      const gaveUp = applyAction(state, giveUp({ fight: 'f1' }))
      expect(gaveUp.fightResult?.result).toBe('lost')
      expect(gaveUp).toEqual(runFightCommand(state, 'f1', lose))
      const waiting = { ...state, fights: [{ ...state.fights[0], battle: { ...state.fights[0].battle!, parry } }] }
      expect(applyAction(waiting, giveUp({ fight: 'f1' }))).toBe(waiting)
    })
  }
})

// --- Naval fights ---

const pirates: FleetShip[] = [{ id: 'pirate-1', kind: 'skiff', crew: 3, riflemen: 6, name: 'Black Gull' }]
const cargo = { ...emptyResources(), copper: 900 }

/** A game with naval fight n1 of this kind waiting in the Mail and then started. */
const navalFightStarted = (kind: NavalFight['kind']): GameState => {
  const trip = frozenTrip(newTradeTrip('t1', cargo, [portShip('s1'), portShip('s2', 'transport', 2, 6)], 0), hours(1))
  const ports = kind === 'seaFight' ? { trips: [trip] } : { ships: [portShip('s1'), portShip('s2')], wallCannons: 2, stockpile: cargo }
  const game = gameWithPort({ ...ports, clock: hours(3), nextRaidAt: hours(1000) })
  const fight: NavalFight = { id: 'n1', kind, trip: kind === 'seaFight' ? 't1' : null, pirates, seed: 42, startedAt: hours(1), battle: null, ships: [], wallCannons: 0 }
  const mail = withNavalFightLetter(game.mail, { fight: 'n1', fightKind: kind, sentAt: fight.startedAt })
  const waiting = { ...game, mail, port: { ...game.port, fights: [fight] } }
  return applyAction(waiting, { type: 'startNavalFight', fight: 'n1', player: LOCAL_PLAYER })
}

/** The giveUp order for naval fight n1. */
const giveUpAtSeaAction: Action = { type: 'navalFightCommand', fight: 'n1', command: { kind: 'giveUp' }, player: LOCAL_PLAYER }

/** The battle with a fight on the deck of its first player ship going on (a pirate boarded it). */
const withFightOnDeck = (battle: NavalBattle, deck: Battle): NavalBattle => {
  const target = battle.ships.find((ship) => ship.side === 'player')!.id
  return { ...battle, boarding: { boarderId: 'pirate-1', targetId: target, battle: deck, enemyShipsLeft: [] } }
}

/** The game with naval fight n1's battle changed by `change`. */
const withNavalBattle = (state: GameState, change: (battle: NavalBattle) => NavalBattle): GameState => {
  const fight = state.port.fights[0]
  return { ...state, port: { ...state.port, fights: [{ ...fight, battle: change(fight.battle!) }] } }
}

describe('giving up a naval fight', () => {
  for (const [kind, name] of [['seaFight', 'pirates at sea'], ['portRaid', 'a port raid']] as const) {
    it(`${name}: loses it just as a lost fight would (the same loss rules), and not while a fight on deck is on`, () => {
      const state = navalFightStarted(kind)
      const fight = state.port.fights[0]
      const gaveUp = applyAction(state, giveUpAtSeaAction)
      expect(gaveUp.port.fightResult?.result).toBe('lost')
      expect(gaveUp).toEqual(finishNavalFight(state, { ...fight, battle: giveUpAtSea(fight.battle!) }, 'lost'))
      const onDeck = withNavalBattle(state, (battle) => withFightOnDeck(battle, makeDeckBattle([])))
      expect(applyAction(onDeck, giveUpAtSeaAction)).toBe(onDeck)
    })
  }

  it('on deck: gives up the fight on deck (lost as if your captain fell), not while the parry game waits', () => {
    const state = navalFightStarted('seaFight')
    const deck = makeDeckBattle([])
    const onDeck = withNavalBattle(state, (battle) => withFightOnDeck(battle, deck))
    const gaveUp = applyAction(onDeck, giveUp({ boarding: 'n1' }))
    // The same as the deck battle turning lost by any command: the sea battle sorts out the boarding.
    expect(gaveUp).toEqual(boardingFightCommand(onDeck, 'n1', lose))
    expect(gaveUp.port.fights[0]?.battle?.boarding ?? null).toBeNull()
    const waiting = withNavalBattle(state, (battle) => withFightOnDeck(battle, { ...deck, parry }))
    expect(applyAction(waiting, giveUp({ boarding: 'n1' }))).toBe(waiting)
  })
})

describe('giving up an aid quest’s sea fight', () => {
  it('loses it just as a lost fight would: the cargo is lost', () => {
    const started = startWith(aidGame(aidOffer('naval')), ['a1'], aidLibrary, 'aid1')
    const state = continueOn(pickAt(started, 0), aidLibrary)
    const quest = state.activeQuest!
    const action: Action = { type: 'aidSeaCommand', quest: quest.id, command: { kind: 'giveUp' }, player: LOCAL_PLAYER }
    const gaveUp = applyAction(state, action)
    const lostBattle = giveUpAtSea(quest.aid!.seaBattle!)
    const ended = afterSeaFight({ ...quest.aid!, seaBattle: lostBattle }, lostBattle)
    expect(gaveUp).toEqual({ ...state, activeQuest: { ...quest, aid: ended.aid, outcome: ended.outcome } })
    expect(gaveUp.activeQuest!.outcome).toEqual(['The pirates took the cargo. The aid is lost.'])
  })
})
