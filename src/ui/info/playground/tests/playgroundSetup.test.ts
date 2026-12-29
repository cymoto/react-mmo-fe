import { describe, expect, it } from 'vitest'
import type { PlaygroundSetup } from '../../../../battle/setup/playground'
import {
  defaultPlaygroundSetup,
  enemyChoices,
  MAX_PLAYGROUND_ENEMIES,
  MAX_PLAYGROUND_TROOPS,
  playgroundResultLine,
  whyCantPlay,
  withEnemyAdded,
  withEnemyRemoved,
  withTroopCount,
} from '../playgroundSetup'

describe('the battle playground setup', () => {
  it('starts as an ambush with a few troops and bandits, ready to play', () => {
    const setup = defaultPlaygroundSetup()
    expect(setup.map).toBe('ambush')
    expect(setup.enemies.length).toBeGreaterThan(0)
    expect(whyCantPlay(setup)).toBeNull()
  })

  it('troop counts stay between 0 and the most allowed, in whole numbers', () => {
    const setup = defaultPlaygroundSetup()
    expect(withTroopCount(setup, 'guard', -3).troops.guard).toBe(0)
    expect(withTroopCount(setup, 'guard', 999).troops.guard).toBe(MAX_PLAYGROUND_TROOPS)
    expect(withTroopCount(setup, 'guard', 2.7).troops.guard).toBe(2)
    expect(withTroopCount(setup, 'guard', Number.NaN).troops.guard).toBe(0)
  })

  it('adds enemies at the end, up to the most allowed, and removes one by its place', () => {
    let setup: PlaygroundSetup = { ...defaultPlaygroundSetup(), enemies: [] }
    setup = withEnemyAdded(withEnemyAdded(setup, 'bandit'), 'skeleton')
    expect(setup.enemies).toEqual(['bandit', 'skeleton'])
    expect(withEnemyRemoved(setup, 0).enemies).toEqual(['skeleton'])
    for (let i = 0; i < 20; i++) setup = withEnemyAdded(setup, 'bandit')
    expect(setup.enemies.length).toBe(MAX_PLAYGROUND_ENEMIES)
  })

  it('says why it cannot play with no troops or no enemies', () => {
    const setup = defaultPlaygroundSetup()
    expect(whyCantPlay({ ...setup, enemies: [] })).toBe('Add at least one enemy.')
    const noTroops = { ...setup, troops: { rifleman: 0, guard: 0, mortarman: 0, priest: 0, pirate: 0 } }
    expect(whyCantPlay(noTroops)).toBe('Add at least one troop or hero.')
  })

  it('lists every enemy kind by name, A to Z', () => {
    const choices = enemyChoices()
    expect(choices.find((choice) => choice.id === 'bandit_brute')?.name).toBe('Bandit brute')
    const names = choices.map((choice) => choice.name)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
  })

  it('says how the battle ended', () => {
    expect(playgroundResultLine('won')).toBe('You won!')
    expect(playgroundResultLine('lost')).toBe('You lost.')
    expect(playgroundResultLine('fighting')).toBeNull()
  })
})
