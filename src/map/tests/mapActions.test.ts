import { describe, expect, it } from 'vitest'
import { MILLISECONDS_PER_HOUR } from '../../core/timeUnits'
import { LOCAL_PLAYER } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { createNewGame, type GameState } from '../../core/gameState'
import { KINGDOM_NAME_MAX } from '../../config/playerCharacter'
import { villageRates } from '../villages'
import { firstVillageOfNewGame, gameWithFirstVillage, neverRaided, withBuildings, withEveryTownOpen } from './testMap'

const HOUR = MILLISECONDS_PER_HOUR
/** A new game with every town open, so no village is locked (see map/townUnlocks.ts). */
const game = () => withEveryTownOpen(createNewGame(0, 1))

/** A new game whose first village has these buildings. */
const gameWithFirstVillageBuildings = (buildings: Parameters<typeof withBuildings>[1]): GameState => {
  return gameWithFirstVillage(withBuildings(firstVillageOfNewGame(), buildings))
}

/** Names the kingdom through applyAction. */
const nameKingdom = (state: GameState, name: string) => applyAction(state, { type: 'nameKingdom', name, player: LOCAL_PLAYER })

/** Sets the first village's stockpile of a resource through applyAction. */
const setStockpile = (state: GameState, resource: string, amount: number) =>
  applyAction(state, { type: 'setStockpile', village: 'v1', resource: resource as never, amount, player: LOCAL_PLAYER })

describe('naming the kingdom', () => {
  it('saves the name, without spaces at the ends', () => {
    expect(nameKingdom(game(), '  Avalon ').map.kingdomName).toBe('Avalon')
  })

  it('ignores an empty name (giving back the very same state) and keeps names short', () => {
    const g = game()
    expect(nameKingdom(g, '')).toBe(g)
    expect(nameKingdom(game(), '   ').map.kingdomName).toBeNull()
    expect(nameKingdom(game(), 'x'.repeat(80)).map.kingdomName).toHaveLength(KINGDOM_NAME_MAX)
    expect(KINGDOM_NAME_MAX).toBe(30)
  })
})

describe('building in a village', () => {
  const buyMine = { type: 'buyBuilding', village: 'v2', building: 'copperMine', player: LOCAL_PLAYER } as const

  it('takes the price and adds the building to that village', () => {
    const after = applyAction({ ...game(), copper: 12_000n }, buyMine)
    expect(after.map.villages[1].buildings.copperMine).toBe(1)
    expect(after.map.villages[0].buildings.copperMine).toBe(0)
    expect(after.copper).toBe(2_000n)
  })

  it('changes nothing when you can’t afford it, or the village or building isn’t real', () => {
    const poor = { ...game(), copper: 9_999n }
    expect(applyAction(poor, buyMine)).toBe(poor)
    const rich = { ...game(), copper: 99_999n }
    expect(applyAction(rich, { ...buyMine, village: 'v9' })).toBe(rich)
    expect(applyAction(rich, { ...buyMine, building: 'castle' as never })).toBe(rich)
  })
})

describe('setting a stockpile', () => {
  it('sets how much of a resource the village keeps, as a whole number, never below 0 (something that isn’t a number counts as 0)', () => {
    expect(setStockpile(game(), 'arrows', 50.7).map.villages[0].stockpile.arrows).toBe(50)
    expect(setStockpile(game(), 'arrows', -5).map.villages[0].stockpile.arrows).toBe(0)
    expect(setStockpile(game(), 'arrows', NaN).map.villages[0].stockpile.arrows).toBe(0)
  })

  it('ignores a resource or village that isn’t real', () => {
    const g = game()
    expect(setStockpile(g, 'gold', 5)).toBe(g)
    expect(applyAction(g, { type: 'setStockpile', village: 'v9', resource: 'arrows', amount: 5, player: LOCAL_PLAYER })).toBe(g)
  })
})

describe('time passing on the map', () => {
  it('a tick runs the world map too', () => {
    const after = applyAction(gameWithFirstVillageBuildings({ copperMine: 1 }), { type: 'tick', now: 5_000, player: LOCAL_PLAYER })
    expect(after.copper).toBe(5n)
    expect(after.map.villages[0].stored.copper).toBeCloseTo(5)
  })

  it('after a long time away, the map only counts the last 8 hours', () => {
    const returnAt = 100 * HOUR + 15 * 60 * 1000
    const after = applyAction(gameWithFirstVillage(neverRaided(withBuildings(firstVillageOfNewGame(), { copperMine: 1 }))), { type: 'resume', now: returnAt, player: LOCAL_PLAYER })
    // Only the last 8 hours count: their convoys have arrived, and the last 15 minutes (since the last convoy left) is still in the village.
    // (A festival or sickness may be going on, so it's 15 minutes at the village's rate right now.)
    expect(after.map.clock).toBe(returnAt)
    expect(after.map.villages[0].stored.copper).toBeCloseTo(15 * 60 * villageRates(after.map.villages[0]).copper)
    expect(after.awayEarnings?.copper).toBe(after.copper)
    expect(after.copper).toBeGreaterThan(8 * 60 * 60)
  })

  it('the away report says how many convoys came, what supplies they brought, and how the raids went', () => {
    const withShops = gameWithFirstVillage(neverRaided(withBuildings(firstVillageOfNewGame(), { copperMine: 1, fletcher: 1 })))
    const after = applyAction(withShops, { type: 'resume', now: 3 * HOUR + 1000, player: LOCAL_PLAYER })
    const report = after.awayEarnings!
    // Convoys leave every 30 minutes and take 1.5 hours, so the ones that left at 0:30, 1:00 and 1:30 have arrived after 3 hours.
    expect(report.convoys).toBe(3)
    expect(report.robbed).toBe(0)
    expect(report.supplies.arrows).toBe(after.map.supplies.arrows)
    expect(report.supplies.arrows).toBeGreaterThan(0)
    expect(report.raidsBeaten + report.raidsLost).toBe(0)
  })
})
