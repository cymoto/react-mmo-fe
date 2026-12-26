import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER, type CreateCharacterAction } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { createNewGame, type GameState } from '../../core/gameState'
import { PLAYER_NAME_MAX_LENGTH, PLAYER_STAT_POINTS, PLAYER_STAT_START } from '../../config/playerCharacter'
import { createCharacter, isPlayerHero, playerHero, pointsLeft, startingCharacterStats } from '../playerCharacter'
import { STAT_NAMES, statTotal } from '../stats'
import type { HeroLook } from '../heroLook'

/** A look the character maker could send: a woman with a teal ponytail. */
const LOOK: HeroLook = { gender: 'female', skin: 'brown', hair: 'ponytail', hairColor: 'teal' }

/** Every stat at the start (2), with all 8 points put into Strength and Agility. */
function spentStats(): Record<string, number> {
  return { ...startingCharacterStats(), strength: 6, agility: 6 }
}

/** A createCharacter action; `extra` changes any part of it. */
function makeAction(extra: Partial<CreateCharacterAction> = {}): CreateCharacterAction {
  return { type: 'createCharacter', name: 'Rook', look: LOOK, stats: spentStats(), player: LOCAL_PLAYER, ...extra }
}

/** A brand-new game with no character yet. */
function newGame(): GameState {
  return createNewGame(1000)
}

describe('starting stats and points', () => {
  it('starts every stat at the configured start', () => {
    const stats = startingCharacterStats()
    for (const stat of STAT_NAMES) expect(stats[stat]).toBe(PLAYER_STAT_START)
  })

  it('counts the points left to spend', () => {
    expect(pointsLeft(startingCharacterStats())).toBe(PLAYER_STAT_POINTS)
    expect(pointsLeft({ ...startingCharacterStats(), faith: PLAYER_STAT_START + 3 })).toBe(PLAYER_STAT_POINTS - 3)
  })
})

describe('createCharacter', () => {
  it('a new game has no character yet', () => {
    expect(newGame().playerHeroId).toBeNull()
    expect(playerHero(newGame())).toBeUndefined()
  })

  it('adds a level 1 hero with that name, look and stats, and no gear, marked as the player’s', () => {
    const game = createCharacter(newGame(), makeAction())
    const hero = playerHero(game)!
    expect(hero).toMatchObject({ name: 'Rook', look: LOOK, level: 1, experience: 0, deity: null, spells: [] })
    expect(hero.gear).toEqual({ weapon: null, armor: null, amulet: null })
    expect(hero.stats).toEqual(spentStats())
    expect(hero.startingStats).toEqual(spentStats())
    expect(game.adventurers).toContain(hero)
    expect(isPlayerHero(game, hero.id)).toBe(true)
  })

  it('gives the hero a fresh id and moves the id counter on', () => {
    const before = newGame()
    const game = createCharacter(before, makeAction())
    expect(game.playerHeroId).toBe(`a${before.nextAdventurerNumber}`)
    expect(game.nextAdventurerNumber).toBe(before.nextAdventurerNumber + 1)
  })

  it('trims spaces from the name', () => {
    expect(playerHero(createCharacter(newGame(), makeAction({ name: '  Rook  ' })))?.name).toBe('Rook')
  })

  it('works through applyAction', () => {
    expect(applyAction(newGame(), makeAction()).playerHeroId).not.toBeNull()
  })

  it('takes any split of the points, even all of them in one stat', () => {
    const allFaith = { ...startingCharacterStats(), faith: PLAYER_STAT_START + PLAYER_STAT_POINTS }
    expect(createCharacter(newGame(), makeAction({ stats: allFaith })).playerHeroId).not.toBeNull()
  })

  it('only works once', () => {
    const made = createCharacter(newGame(), makeAction())
    expect(createCharacter(made, makeAction({ name: 'Again' }))).toBe(made)
  })

  it('turns away an empty name, a blank name and a name that is too long', () => {
    const game = newGame()
    expect(createCharacter(game, makeAction({ name: '' }))).toBe(game)
    expect(createCharacter(game, makeAction({ name: '   ' }))).toBe(game)
    expect(createCharacter(game, makeAction({ name: 'x'.repeat(PLAYER_NAME_MAX_LENGTH + 1) }))).toBe(game)
    expect(createCharacter(game, makeAction({ name: 42 as unknown as string }))).toBe(game)
  })

  it('takes a name of exactly the longest length', () => {
    const longest = 'x'.repeat(PLAYER_NAME_MAX_LENGTH)
    expect(playerHero(createCharacter(newGame(), makeAction({ name: longest })))?.name).toBe(longest)
  })

  it('turns away a look that is not a whole, valid look', () => {
    const game = newGame()
    expect(createCharacter(game, makeAction({ look: { ...LOOK, hair: 'spiky' } }))).toBe(game)
    expect(createCharacter(game, makeAction({ look: { ...LOOK, hairColor: 'green' } }))).toBe(game)
    expect(createCharacter(game, makeAction({ look: null }))).toBe(game)
  })

  it('turns away points not all spent, too many points, a stat under the start, a missing stat or a fraction', () => {
    const game = newGame()
    const start = startingCharacterStats()
    expect(createCharacter(game, makeAction({ stats: start }))).toBe(game)
    expect(createCharacter(game, makeAction({ stats: { ...spentStats(), wisdom: PLAYER_STAT_START + 1 } }))).toBe(game)
    expect(createCharacter(game, makeAction({ stats: { ...spentStats(), strength: 7, wisdom: PLAYER_STAT_START - 1 } }))).toBe(game)
    const { toughness: _t, ...missing } = spentStats()
    expect(createCharacter(game, makeAction({ stats: missing }))).toBe(game)
    expect(createCharacter(game, makeAction({ stats: { ...spentStats(), strength: 5.5, agility: 6.5 } }))).toBe(game)
  })

  it('keeps only the six stats, whatever else the action sends', () => {
    const hero = playerHero(createCharacter(newGame(), makeAction({ stats: { ...spentStats(), luck: 9 } })))!
    expect(Object.keys(hero.stats).sort()).toEqual([...STAT_NAMES].sort())
    expect(statTotal(hero.stats)).toBe(STAT_NAMES.length * PLAYER_STAT_START + PLAYER_STAT_POINTS)
  })
})

describe('isPlayerHero', () => {
  it('is false for everyone when there is no character', () => {
    expect(isPlayerHero(newGame(), 'a1')).toBe(false)
  })

  it('is false for other heroes', () => {
    const game = createCharacter(newGame(), makeAction())
    expect(isPlayerHero(game, 'a999')).toBe(false)
  })
})
