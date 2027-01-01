import { describe, expect, it } from 'vitest'
import { AID_STOP_PLANS } from '../../../config/aidQuests'
import { withEveryTownOpen } from '../../../map/tests/testMap'
import { portShip } from '../../../port/tests/testPort'
import { library } from './testLibrary'
import { startWith } from '../../tests/testQuest'
import { aidFleet, aidStartBlock } from '../aidStart'
import { aidGame, aidOffer, AID_SHIPS } from './testAid'

describe('aidStartBlock', () => {
  it('lets a ground aid quest start with enough food and medicine in the kingdom', () => {
    expect(aidStartBlock(aidGame(), aidOffer().aid!)).toBeNull()
  })

  it('says how much more food or medicine it needs', () => {
    expect(aidStartBlock(aidGame(aidOffer('ground', 100, 60), 40, 300), aidOffer('ground', 100, 60).aid!)).toBe('Needs 60 more food')
    expect(aidStartBlock(aidGame(aidOffer('ground', 100, 60), 300, 10), aidOffer('ground', 100, 60).aid!)).toBe('Needs 50 more medicine')
  })

  it('needs the port open and a crewed transport in port for a sea route', () => {
    const naval = aidOffer('naval')
    expect(aidStartBlock(aidGame(naval), naval.aid!)).toBeNull()
    const shut = aidGame(naval)
    expect(aidStartBlock({ ...shut, map: { ...shut.map, openTowns: ['v4'] } }, naval.aid!)).toBe('Needs the port town open')
    expect(aidStartBlock(aidGame(naval, 300, 300, [portShip('s2', 'escort')]), naval.aid!)).toBe('Needs a crewed transport in port')
    expect(aidStartBlock(aidGame(naval, 300, 300, [portShip('s1', 'transport', 0, 0)]), naval.aid!)).toBe('Needs a crewed transport in port')
  })
})

describe('aidFleet', () => {
  it('sends every ship in port that has a sailor aboard', () => {
    const game = withEveryTownOpen(aidGame(aidOffer('both'), 300, 300, [...AID_SHIPS, portShip('s3', 'escort', 0, 0)]))
    expect(aidFleet(game).map((ship) => ship.id)).toEqual(['s1', 's2'])
  })
})

describe('starting an aid quest', () => {
  it('takes the cargo out of the kingdom, then the party takes the rest of the supplies as usual', () => {
    const started = startWith(aidGame(), ['a1'], library, 'aid1')
    const quest = started.activeQuest!
    expect(quest.aid!.carried).toEqual({ food: 100, medicine: 60 })
    expect(quest.aid!.plan).toEqual(AID_STOP_PLANS.ground)
    expect(quest.supplies.food).toBe(200)
    expect(quest.supplies.medicine).toBe(240)
    expect(started.map.supplies.food).toBe(0)
    expect(started.questOffers).toEqual([])
  })

  it('won’t start without enough food and medicine', () => {
    const game = aidGame(aidOffer('ground', 100, 60), 99, 300)
    expect(startWith(game, ['a1'], library, 'aid1')).toBe(game)
  })

  it('sails off with the port’s crewed ships on a sea route', () => {
    const started = startWith(aidGame(aidOffer('naval')), ['a1'], library, 'aid1')
    expect(started.activeQuest!.aid!.ships.map((ship) => ship.id)).toEqual(['s1', 's2'])
    expect(started.port.ships).toEqual([])
  })

  it('keeps the ships in port on a ground route', () => {
    const started = startWith(aidGame(), ['a1'], library, 'aid1')
    expect(started.activeQuest!.aid!.ships).toEqual([])
    expect(started.port.ships).toHaveLength(2)
  })
})
