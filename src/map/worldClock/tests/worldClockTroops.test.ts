import { describe, expect, it } from 'vitest'
import { CONVOY_EVERY_MS } from '../../../config/map'
import { noTroops, type TroopCounts } from '../../../config/troops'
import type { GameState } from '../../../core/gameState'
import { letterForFight } from '../../../mail/fightLetters'
import { tripSeconds } from '../../convoys/convoys'
import { ambushStrength, defenseStrength } from '../../raids/fights'
import { advanceWorld } from '../worldClock'
import type { Village } from '../../villages'
import { firstVillageOfNewGame, gameWithFirstVillage, seedsUntil } from '../../tests/testMap'
import { LOCAL_PLAYER } from '../../../core/actions'
import { applyAction } from '../../../core/applyAction'
import { runFightCommand } from '../../raids/fightBattles'
import { addMoney } from '../../../economy/money'

const GAP = CONVOY_EVERY_MS

/** Three guards at home. */
const THREE_GUARDS: TroopCounts = { ...noTroops(), guard: 3 }

/**
 * A new game at time 0 whose first village has a copper mine and a garrison
 * at this level, these troops at home and this escort (any other changes on top).
 */
const gameWithTroops = (troops: TroopCounts, escort: TroopCounts, garrisonLevel = 200, changes: Partial<Village> = {}): GameState => {
  const first = firstVillageOfNewGame()
  const buildings = { ...first.buildings, copperMine: 1, garrison: 1 }
  return gameWithFirstVillage({ ...first, buildings, garrisonLevel, troops, escort, ...changes })
}

/** When the first convoy (leaving at the first half hour) gets to the kingdom. */
const firstArrival = (game: GameState) => GAP + tripSeconds(game.map.villages[0]) * 1000

describe('escorts on convoys', () => {
  it('a leaving convoy takes the escort from the troops at home', () => {
    const game = gameWithTroops(THREE_GUARDS, { ...noTroops(), guard: 2 })
    const after = advanceWorld(game, GAP)
    expect(after.map.convoys[0].troops).toEqual({ ...noTroops(), guard: 2 })
    expect(after.map.villages[0].troops).toEqual({ ...noTroops(), guard: 1 })
  })

  it('takes only what’s at home when there aren’t enough', () => {
    const game = gameWithTroops({ ...noTroops(), guard: 1 }, { ...noTroops(), guard: 2, priest: 1 })
    const after = advanceWorld(game, GAP)
    expect(after.map.convoys[0].troops).toEqual({ ...noTroops(), guard: 1 })
    expect(after.map.villages[0].troops).toEqual(noTroops())
  })

  it('the troops are home again as soon as the convoy arrives', () => {
    const game = gameWithTroops(THREE_GUARDS, { ...noTroops(), guard: 2 })
    const arrival = firstArrival(game)
    const onTheRoad = advanceWorld(game, arrival - 1)
    // The convoy that left after it took the last guard: 2 + 1 out, none home.
    expect(onTheRoad.map.villages[0].troops.guard).toBe(0)
    // It arrives just as the next convoy leaves, and the two guards it brought home ride out again with that one.
    const arrived = advanceWorld(onTheRoad, arrival)
    expect(arrived.map.convoys.find((convoy) => convoy.leftAt === GAP)).toBeUndefined()
    expect(arrived.map.convoys.find((convoy) => convoy.leftAt === arrival)?.troops.guard).toBe(2)
  })
})

describe('an ambushed convoy with troops', () => {
  // A low garrison and a bandit camp make an ambush likely, so a seed with one is quick to find.
  const camped = gameWithTroops(THREE_GUARDS, THREE_GUARDS, 1, { banditCamp: true })
  const ambushed = seedsUntil((seed) => {
    const after = advanceWorld({ ...camped, seed }, firstArrival(camped))
    return after.fights.some((fight) => fight.kind === 'ambush') ? after : null
  })
  const fight = ambushed.fights.find((each) => each.kind === 'ambush')!
  const convoy = ambushed.map.convoys.find((each) => each.id === fight.convoy)!

  it('is frozen halfway along its road instead of being robbed', () => {
    expect(convoy.frozenAt).toBe(GAP + (tripSeconds(camped.map.villages[0]) * 1000) / 2)
    expect(convoy.load.copper).toBeGreaterThan(0)
    expect(ambushed.map.tally.convoysRobbed).toBe(0)
  })

  it('makes a fight with the convoy’s troops, sized by what the load is worth', () => {
    expect(fight).toMatchObject({ village: 'v1', troops: THREE_GUARDS, battle: null, startedAt: convoy.frozenAt, strength: ambushStrength(convoy.load) })
  })

  it('sends a letter about it', () => {
    expect(letterForFight(ambushed.mail, fight.id)?.title).toBe(`Your convoy from ${camped.map.villages[0].name} was ambushed`)
    expect(ambushed.nextFightNumber).toBe(2)
  })

  it('stays where it is, however long passes, until its fight is done', () => {
    const muchLater = advanceWorld(ambushed, firstArrival(camped) + 10 * GAP)
    expect(muchLater.map.convoys.find((each) => each.id === convoy.id)).toEqual(convoy)
  })
})

describe('a village raid with troops at home', () => {
  // Lots of copper stored above the stockpile, so raiders always have something to take; a low garrison so raids come.
  const guarded = gameWithTroops(THREE_GUARDS, noTroops(), 1, { stockpile: { ...firstVillageOfNewGame().stockpile, copper: 1_000_000 } })
  const name = guarded.map.villages[0].name

  it('the troops may beat the raiders off by themselves: nothing is lost', () => {
    const beaten = seedsUntil((seed) => {
      const after = advanceWorld({ ...guarded, seed }, GAP)
      return after.map.log.includes(`${name}'s troops beat off a raid.`) ? after : null
    })
    expect(beaten.map.tally.raidsBeaten).toBe(1)
    expect(beaten.fights).toEqual([])
    expect(beaten.map.villages[0].troops).toEqual(THREE_GUARDS)
  })

  describe('when they don’t', () => {
    const attacked = seedsUntil((seed) => {
      const after = advanceWorld({ ...guarded, seed }, GAP)
      return after.fights.length > 0 ? after : null
    })
    const fight = attacked.fights[0]

    it('a defense fight waits for the player, with the troops at home on the walls, sized by the village’s buildings', () => {
      expect(fight).toMatchObject({ kind: 'defense', village: 'v1', convoy: null, troops: THREE_GUARDS, strength: defenseStrength(guarded.map.villages[0]) })
      expect(attacked.map.villages[0].troops).toEqual(noTroops())
      expect(letterForFight(attacked.mail, fight.id)?.title).toBe(`${name} is under attack`)
    })

    it('the village keeps what it has stored and goes on making things, but sends no convoys and isn’t raided again', () => {
      expect(attacked.map.villages[0].stored.copper).toBeGreaterThan(0)
      const later = advanceWorld(attacked, 10 * GAP)
      expect(later.map.villages[0].stored.copper).toBeCloseTo(attacked.map.villages[0].stored.copper + 9 * GAP / 1000)
      expect(later.map.convoys.filter((convoy) => convoy.village === 'v1')).toEqual(attacked.map.convoys.filter((convoy) => convoy.village === 'v1'))
      expect(later.fights.filter((each) => each.village === 'v1')).toHaveLength(1)
    })
  })
})

describe('fights’ seeds', () => {
  it('every fight gets its own seed', () => {
    const many = seedsUntil((seed) => {
      const game = gameWithTroops(THREE_GUARDS, noTroops(), 1, { stockpile: { ...firstVillageOfNewGame().stockpile, copper: 1_000_000 } })
      const second = { ...game.map.villages[1], buildings: { ...game.map.villages[1].buildings, copperMine: 1, garrison: 1 }, garrisonLevel: 1, troops: THREE_GUARDS }
      const withTwo = { ...game, seed, map: { ...game.map, villages: [game.map.villages[0], second, ...game.map.villages.slice(2)] } }
      const after = advanceWorld(withTwo, 4 * GAP)
      return after.fights.length >= 2 ? after : null
    })
    expect(many.fights[0].seed).not.toBe(many.fights[1].seed)
    expect(many.fights.map((fight) => fight.id)).toEqual(['f1', 'f2'])
  })
})

describe('an ambush from start to finish', () => {
  it('won, the convoy carries on later and delivers its load, and its troops come home', () => {
    const camped = gameWithTroops(THREE_GUARDS, THREE_GUARDS, 1, { banditCamp: true })
    const ambushed = seedsUntil((seed) => {
      const after = advanceWorld({ ...camped, seed }, firstArrival(camped))
      return after.fights.length === 1 && after.fights[0].kind === 'ambush' && after.fights[0].convoy === 'c1' ? after : null
    })
    const convoy = ambushed.map.convoys.find((each) => each.id === 'c1')!
    const started = applyAction(ambushed, { type: 'startFight', fight: 'f1', player: LOCAL_PLAYER })
    const won = runFightCommand(started, 'f1', (battle) => ({ ...battle, result: 'won' }))
    const heldFor = ambushed.map.clock - convoy.frozenAt!
    const newArrival = convoy.arrivesAt + heldFor
    // Just before its new arrival it's still on the road; at it, its copper comes in.
    const before = advanceWorld(won, newArrival - 1)
    expect(before.map.convoys.some((each) => each.id === 'c1')).toBe(true)
    const after = advanceWorld(before, newArrival)
    expect(after.map.convoys.some((each) => each.id === 'c1')).toBe(false)
    expect(after.copper).toBeGreaterThanOrEqual(addMoney(before.copper, convoy.load.copper))
    expect(after.map.log).toContain(`A convoy from ${camped.map.villages[0].name} arrived.`)
  })
})
