/**
 * Upgrading saves to version 32 (see ../version32.ts), and mending bad looks
 * in any save as it's read (see ../../missingHeroLooks.ts).
 * Each test reads an old save through readSave, so it runs every later upgrade too.
 */
import { describe, expect, it } from 'vitest'
import { readSave } from '../../saveFormat'
import { createNewGame, SAVE_VERSION } from '../../../gameState'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'
import { isHeroLook, type HeroLook } from '../../../../heroes/heroLook'

/** A saved hero as version 31 saved it: everything but a look. */
function oldHero(id: string, name = 'Wren') {
  const { look: _none, ...hero } = makeTestAdventurer({ id, name })
  return hero
}

/** A version 31 save with these heroes on the roster and these recruits at the inn. */
function oldSave(adventurers: unknown[], recruits: unknown[] = []) {
  return JSON.stringify({ ...createNewGame(1000), version: 31, adventurers, recruits })
}

describe('upgrading a save to version 32 (hero looks)', () => {
  it('gives every hero on the roster and every recruit at the inn a valid look', () => {
    const upgraded = readSave(oldSave([oldHero('a1'), oldHero('a2', 'Bo')], [oldHero('a3', 'Pip')]))!
    expect(upgraded.version).toBe(SAVE_VERSION)
    for (const hero of [...upgraded.adventurers, ...upgraded.recruits]) expect(isHeroLook(hero.look)).toBe(true)
  })

  it('gives the same hero the same look every time the save is loaded', () => {
    const text = oldSave([oldHero('a1'), oldHero('a2', 'Bo')], [oldHero('a3', 'Pip')])
    expect(readSave(text)).toEqual(readSave(text))
  })

  it('gives heroes different looks (not one look for everyone)', () => {
    const heroes = Array.from({ length: 20 }, (_, i) => oldHero(`a${i + 1}`, `Hero ${i}`))
    const looks = readSave(oldSave(heroes))!.adventurers.map((hero) => JSON.stringify(hero.look))
    expect(new Set(looks).size).toBeGreaterThan(1)
  })

  it('leaves the rest of each hero as it was', () => {
    const upgraded = readSave(oldSave([oldHero('a1')]))!
    const { look: _look, ...rest } = upgraded.adventurers[0]
    expect(rest).toEqual(oldHero('a1'))
  })

  it('upgrades a version 31 save with no heroes and leaves it as it was', () => {
    const fresh = createNewGame(1000)
    expect(readSave(JSON.stringify({ ...fresh, version: 31 }))).toEqual(fresh)
  })
})

describe('mending looks when a save is read', () => {
  const look: HeroLook = { gender: 'female', skin: 'brown', hair: 'braid', hairColor: 'white' }

  it('keeps a valid look exactly', () => {
    const save = { ...createNewGame(1000), adventurers: [makeTestAdventurer({ look })] }
    expect(readSave(JSON.stringify(save))!.adventurers[0].look).toEqual(look)
  })

  it('rolls a new look for a broken one (unknown ids, or hair for the other gender)', () => {
    const broken = [
      { ...look, gender: 'male' },
      { ...look, skin: 'green' },
      'not a look',
    ]
    const heroes = broken.map((bad, i) => ({ ...makeTestAdventurer({ id: `a${i}` }), look: bad }))
    const save = { ...createNewGame(1000), adventurers: heroes }
    for (const hero of readSave(JSON.stringify(save))!.adventurers) expect(isHeroLook(hero.look)).toBe(true)
  })
})
