import { describe, expect, it } from 'vitest'
import { PIRATE_RIFLEMAN_POTIONS } from '../../../config/boarding'
import { livingUnits } from '../../battleState'
import { tileKey } from '../../grid'
import { createBoardingBattle, fallenOnDeck, placedOnDeck, type BoardingSetup } from '../boardingSetup'
import { mastColumn } from '../deckMap'
import { playgroundCaptainUnit } from '../deckCrew'

const setup: BoardingSetup = {
  deck: 'skirmisher',
  playerBoards: true,
  player: { riflemen: 3, crew: 0, captain: playgroundCaptainUnit('captain-p1') },
  pirates: { riflemen: 2, crew: 4 },
}

describe('createBoardingBattle', () => {
  const battle = createBoardingBattle(setup)

  it('puts everyone on the boarded ship’s deck, on turn 1', () => {
    expect(battle.map).toMatchObject({ cols: 7, rows: 7, deck: true })
    expect(battle).toMatchObject({ turn: 1, result: 'fighting' })
    expect(battle.units).toHaveLength(1 + 3 + 1 + 2 + 4)
  })

  it('the player’s side: their captain, and riflemen with no potions of their own, left of the masts', () => {
    const party = livingUnits(battle, 'party')
    expect(party.map((unit) => unit.id)).toEqual(['captain-p1', 'troop-rifleman-1', 'troop-rifleman-2', 'troop-rifleman-3'])
    expect(party[0].captain).toBe(true)
    expect(party.slice(1).every((unit) => unit.items === undefined && unit.weapon === 'musket')).toBe(true)
    // In the navy's own colours (their own sprite sheet), not as garrison riflemen.
    expect(party.slice(1).every((unit) => unit.kind === 'navy_rifleman')).toBe(true)
    expect(party.every((unit) => unit.tile.x < mastColumn(7))).toBe(true)
  })

  it('the pirates: the Pirate Captain, riflemen with potions and deckhands with clubs, on the right', () => {
    const pirates = livingUnits(battle, 'enemy')
    expect(pirates.map((unit) => unit.kind)).toEqual(['pirate_captain', 'pirate_rifleman', 'pirate_rifleman', 'pirate_deckhand', 'pirate_deckhand', 'pirate_deckhand', 'pirate_deckhand'])
    expect(pirates[0]).toMatchObject({ id: 'pirate-captain', captain: true })
    expect(pirates.filter((unit) => unit.kind === 'pirate_rifleman').every((unit) => unit.items?.potion === PIRATE_RIFLEMAN_POTIONS)).toBe(true)
    expect(pirates.every((unit) => unit.tile.x >= mastColumn(7))).toBe(true)
  })

  it('the player’s captain brings the items their hero carries', () => {
    const captain = { ...playgroundCaptainUnit('captain-p1'), items: { potion: 3 } }
    const deck = createBoardingBattle({ ...setup, player: { ...setup.player, captain } })
    expect(deck.units.find((unit) => unit.id === 'captain-p1')!.items).toEqual({ potion: 3 })
  })

  it('never puts two people on one tile, or anyone on a mast', () => {
    const keys = battle.units.map((unit) => tileKey(unit.tile))
    expect(new Set(keys).size).toBe(keys.length)
    expect(battle.units.some((unit) => battle.map.walls.some((mast) => tileKey(mast) === tileKey(unit.tile)))).toBe(false)
  })

  it('works with no player captain too (a ship taken in the fight sails without one)', () => {
    const captainless = createBoardingBattle({ ...setup, player: { ...setup.player, captain: null } })
    expect(livingUnits(captainless, 'party').some((unit) => unit.captain)).toBe(false)
    expect(captainless.result).toBe('fighting')
  })

  it('leaves aboard their own ship whoever doesn’t fit on their half of the deck', () => {
    const crowded = createBoardingBattle({ ...setup, deck: 'skiff', pirates: { riflemen: 12, crew: 16 } })
    expect(livingUnits(crowded, 'enemy').length).toBeLessThan(1 + 12 + 16)
    expect(placedOnDeck(crowded, 'enemy').crew).toBeLessThan(16)
  })
})

describe('counting the people on deck', () => {
  it('a boarding battle saved before the navy had its own sheets (garrison riflemen, plain sailors) still counts them', () => {
    const battle = createBoardingBattle({ ...setup, player: { ...setup.player, crew: 2 } })
    const old = battle.units.map((unit) => (unit.kind === 'navy_rifleman' ? { ...unit, kind: 'rifleman' } : unit.kind === 'navy_sailor' ? { ...unit, kind: 'sailor' } : unit))
    expect(placedOnDeck({ ...battle, units: old }, 'party')).toEqual({ riflemen: 3, crew: 2 })
  })

  it('counts who went on deck and who fell, riflemen and crew apart, for each side', () => {
    const battle = createBoardingBattle(setup)
    const fallen = battle.units.map((unit) => (unit.id === 'troop-rifleman-2' || unit.id === 'pirate-deckhand-1' ? { ...unit, hp: 0 } : unit))
    const after = { ...battle, units: fallen }
    expect(placedOnDeck(after, 'party')).toEqual({ riflemen: 3, crew: 0 })
    expect(fallenOnDeck(after, 'party')).toEqual({ riflemen: 1, crew: 0 })
    expect(placedOnDeck(after, 'enemy')).toEqual({ riflemen: 2, crew: 4 })
    expect(fallenOnDeck(after, 'enemy')).toEqual({ riflemen: 0, crew: 1 })
  })
})
