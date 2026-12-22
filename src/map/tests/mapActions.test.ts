import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { villageRates } from '../villages'
import { createNewGame } from '../../core/gameState'

const START = 0
const game = () => createNewGame(START, 1)

describe('naming the kingdom', () => {
  it('saves the name, without spaces at the ends', () => {
    const after = applyAction(game(), { type: 'nameKingdom', name: '  Avalon ', player: LOCAL_PLAYER })
    expect(after.map.kingdomName).toBe('Avalon')
  })

  it('ignores an empty name and keeps names short', () => {
    expect(applyAction(game(), { type: 'nameKingdom', name: '   ', player: LOCAL_PLAYER }).map.kingdomName).toBeNull()
    const long = applyAction(game(), { type: 'nameKingdom', name: 'x'.repeat(80), player: LOCAL_PLAYER })
    expect(long.map.kingdomName).toHaveLength(30)
  })
})

describe('building in a village', () => {
  const buyMine = { type: 'buyBuilding', village: 'v2', building: 'copperMine', player: LOCAL_PLAYER } as const

  it('takes the price and adds the building to that village', () => {
    const after = applyAction({ ...game(), copper: 12_000 }, buyMine)
    expect(after.map.villages[1].buildings.copperMine).toBe(1)
    expect(after.map.villages[0].buildings.copperMine).toBe(0)
    expect(after.copper).toBe(2_000)
  })

  it('changes nothing when you can’t afford it, or the village or building isn’t real', () => {
    const poor = { ...game(), copper: 9_999 }
    expect(applyAction(poor, buyMine)).toBe(poor)
    const rich = { ...game(), copper: 99_999 }
    expect(applyAction(rich, { ...buyMine, village: 'v9' })).toBe(rich)
    expect(applyAction(rich, { ...buyMine, building: 'castle' as never })).toBe(rich)
  })
})

describe('setting a stockpile', () => {
  it('sets how much of a resource the village keeps, as a whole number', () => {
    const after = applyAction(game(), { type: 'setStockpile', village: 'v1', resource: 'arrows', amount: 50.7, player: LOCAL_PLAYER })
    expect(after.map.villages[0].stockpile.arrows).toBe(50)
  })

  it('never goes below 0 and ignores a resource that isn’t real', () => {
    const negative = applyAction(game(), { type: 'setStockpile', village: 'v1', resource: 'arrows', amount: -5, player: LOCAL_PLAYER })
    expect(negative.map.villages[0].stockpile.arrows).toBe(0)
    const g = game()
    expect(applyAction(g, { type: 'setStockpile', village: 'v1', resource: 'gold' as never, amount: 5, player: LOCAL_PLAYER })).toBe(g)
  })
})

describe('time passing on the map', () => {
  it('a tick runs the world map too', () => {
    const g = game()
    const village = { ...g.map.villages[0], buildings: { ...g.map.villages[0].buildings, copperMine: 1 } }
    const withMine = { ...g, map: { ...g.map, villages: [village, ...g.map.villages.slice(1)] } }
    const after = applyAction(withMine, { type: 'tick', now: 5_000, player: LOCAL_PLAYER })
    expect(after.copper).toBe(5)
    expect(after.map.villages[0].stored.copper).toBeCloseTo(5)
  })

  it('after a long time away, the map only counts the last 8 hours', () => {
    const g = game()
    const village = { ...g.map.villages[0], buildings: { ...g.map.villages[0].buildings, copperMine: 1, garrison: 200 } }
    const withMine = { ...g, map: { ...g.map, villages: [village, ...g.map.villages.slice(1)] } }
    const after = applyAction(withMine, { type: 'resume', now: 100 * 60 * 60 * 1000 + 15 * 60 * 1000, player: LOCAL_PLAYER })
    // Only the last 8 hours count: their convoys have arrived, and the last 15 minutes (since the last convoy left) is still in the village.
    // (A festival or sickness may be going on, so it's 15 minutes at the village's rate right now.)
    expect(after.map.clock).toBe(100 * 60 * 60 * 1000 + 15 * 60 * 1000)
    expect(after.map.villages[0].stored.copper).toBeCloseTo(15 * 60 * villageRates(after.map.villages[0]).copper)
    expect(after.awayEarnings?.copper).toBe(after.copper)
    expect(after.copper).toBeGreaterThan(8 * 60 * 60)
  })

  it('the away report says how many convoys came, what supplies they brought, and how the raids went', () => {
    const g = game()
    const village = { ...g.map.villages[0], buildings: { ...g.map.villages[0].buildings, copperMine: 1, fletcher: 1, garrison: 200 } }
    const withShops = { ...g, map: { ...g.map, villages: [village, ...g.map.villages.slice(1)] } }
    const after = applyAction(withShops, { type: 'resume', now: 3 * 60 * 60 * 1000 + 1000, player: LOCAL_PLAYER })
    const report = after.awayEarnings!
    // Convoys leave every 30 minutes and take 1.5 hours, so the ones that left at 0:30, 1:00 and 1:30 have arrived after 3 hours.
    expect(report.convoys).toBe(3)
    expect(report.robbed).toBe(0)
    expect(report.supplies.arrows).toBe(after.map.supplies.arrows)
    expect(report.supplies.arrows).toBeGreaterThan(0)
    expect(report.raidsBeaten + report.raidsLost).toBe(0)
  })
})
