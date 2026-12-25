import { describe, expect, it } from 'vitest'
import { SHIP_KIND_IDS, WALL_CANNON_HP, WALL_CANNON_PRICE, WALL_CANNON_RANGE } from '../../config/port'
import { formatCoins } from '../../economy/coins'
import { shipEntries, shipEntryId, shipKindOfEntry, shipNumbersText, WALL_CANNON_ENTRY_ID } from '../shipEntries'

const byId = (id: string) => shipEntries().find((entry) => entry.id === id)!

describe('ship entries', () => {
  it('lists every ship kind, then the wall cannon', () => {
    expect(shipEntries().map((entry) => entry.id)).toEqual([...SHIP_KIND_IDS.map(shipEntryId), WALL_CANNON_ENTRY_ID])
  })

  it('gives a player ship its numbers, room aboard, price and build time', () => {
    const escort = byId(shipEntryId('escort'))
    expect(escort.name).toBe('Escort')
    expect(escort.facts).toContain('Built at the Shipyard')
    expect(escort.facts).toContain('4 cannons · Hull 22 · Move 4')
    expect(escort.facts).toContain('Room for 6 sailors and 4 riflemen')
    expect(escort.facts.join(' ')).toMatch(/Price: .+, built in 4 hours/)
  })

  it('says a Transport has no cannons', () => {
    expect(byId(shipEntryId('transport')).facts).toContain('No cannons · Hull 16 · Move 5')
  })

  it('gives a pirate ship the men it sails with and no price', () => {
    const skiff = byId(shipEntryId('skiff'))
    expect(skiff.facts).toContain('Sailed by pirates')
    expect(skiff.facts).toContain('Sails with 3 sailors and 6 riflemen')
    expect(skiff.facts.join(' ')).not.toContain('Price')
  })

  it('finds the kind from an entry id, and writes a kind’s numbers in one line', () => {
    expect(shipKindOfEntry(shipEntryId('raider'))).toBe('raider')
    expect(shipKindOfEntry(WALL_CANNON_ENTRY_ID)).toBeUndefined()
    expect(shipNumbersText('ship-of-the-line')).toBe('8 cannons · Hull 45 · Move 2')
  })

  it('gives the wall cannon its hull, range and price', () => {
    const wall = byId(WALL_CANNON_ENTRY_ID)
    expect(wall.name).toBe('Wall cannon')
    expect(wall.facts).toContain(`1 cannon · Hull ${WALL_CANNON_HP} · Fires ${WALL_CANNON_RANGE} tiles out along its row`)
    expect(wall.facts).toContain(`Price: ${formatCoins(WALL_CANNON_PRICE)}`)
  })
})
