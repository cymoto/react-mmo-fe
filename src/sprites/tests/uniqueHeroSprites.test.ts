import { describe, expect, it } from 'vitest'
import { makeTestUnit } from '../../battle/tests/testUnit'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { attackRowFor, uniqueAttackRowOf } from '../attackRows'
import { customSheetUrl, placeholderSheetUrl } from '../sheetUrls'
import layoutFile from '../../../public/art/sprites/layout.json'
import type { SpriteLayout } from '../spriteSheets'
import { adventurerLayers, adventurerPortraitLayers, battleLayersOf, isDrawnFacingRight, spriteLayersFor, unitPortraitLayers } from '../unitSprites'

// A unique hero (like Noelani) is drawn from one whole sheet of her own, unique/<id>.png, cut like a
// hero sheet (the six hero rows) and facing right like the heroes. Her pistols are part of it.
// In battle she can ride a battle sheet of her own instead (src/config/uniqueHeroes.ts battleSheet):
// Noelani's is unique/noelani-mounted.png, her on a brown horse.
const noelani = { ...makeTestUnit({ weapon: 'short-sword', look: { gender: 'female', skin: 'pale', hair: 'long', hairColor: 'blue' } }), uniqueHeroId: 'noelani' as const }
const weaponRows = { 'short-sword': 'swing', musket: 'shoot-gun' }
const LAYOUT = layoutFile as SpriteLayout

describe('a unique hero in battle', () => {
  it('rides her battle sheet (Noelani on her brown horse), whatever look or weapon the unit carries', () => {
    expect(spriteLayersFor(noelani, 'plate-armor')).toEqual([{ kind: 'unique', id: 'noelani-mounted' }])
  })

  it('is drawn from her standing sheet when she has no battle sheet', () => {
    expect(battleLayersOf(undefined, 'noelani')).toEqual([{ kind: 'unique', id: 'noelani' }])
    expect(battleLayersOf({ id: 'noelani-mounted', attackRow: 'shoot' }, 'noelani')).toEqual([{ kind: 'unique', id: 'noelani-mounted' }])
  })

  it('faces right like the heroes', () => {
    expect(isDrawnFacingRight(noelani)).toBe(true)
  })

  it('keeps her standing sheet for her round portrait in the unit info, so her face shows (not the horse)', () => {
    expect(unitPortraitLayers(noelani, null)).toEqual([{ kind: 'unique', id: 'noelani' }])
  })

  it('plays her battle sheet’s attack row for a normal attack (the horse rears and she fires: "shoot")', () => {
    expect(attackRowFor(noelani, 'attacks', weaponRows)).toBe('shoot')
  })

  it('plays the cast row when casting (her mounted sheet has none, so it shows her idle row)', () => {
    expect(attackRowFor(noelani, 'casts Heal', weaponRows)).toBe('cast')
  })

  it('plays her standing sheet’s twin-pistol row when she has no battle sheet', () => {
    expect(uniqueAttackRowOf(undefined)).toBe('shoot-gun')
    expect(uniqueAttackRowOf({ id: 'noelani-mounted', attackRow: 'shoot' })).toBe('shoot')
  })
})

describe('a unique hero outside battle (an adventurer with a uniqueHeroId)', () => {
  const adventurer = { ...makeTestAdventurer({ gear: { armor: 'mage-robe', weapon: 'oak-staff' } }), uniqueHeroId: 'noelani' as const }

  it('stands in her own sheet, and her portrait is cut from it', () => {
    expect(adventurerLayers(adventurer)).toEqual([{ kind: 'unique', id: 'noelani' }])
    expect(adventurerPortraitLayers(adventurer)).toEqual([{ kind: 'unique', id: 'noelani' }])
  })

  it('an ordinary adventurer keeps their own layers, with no weapon in the portrait', () => {
    const plain = makeTestAdventurer({ gear: { armor: 'mage-robe', weapon: 'oak-staff' } })
    expect(adventurerPortraitLayers(plain)).toEqual(adventurerLayers(plain).filter((layer) => layer.kind !== 'weapons'))
  })
})

describe('where a unique hero sheet lives', () => {
  it('is unique/<id>.png, and a hand-drawn one goes at custom/unique/<id>.png', () => {
    expect(placeholderSheetUrl('unique', 'noelani')).toBe('/art/sprites/unique/noelani.png')
    expect(customSheetUrl('unique', 'noelani')).toBe('/art/sprites/custom/unique/noelani.png')
  })

  it('puts her battle sheet beside it: unique/noelani-mounted.png, and custom/unique/noelani-mounted.png wins', () => {
    expect(placeholderSheetUrl('unique', 'noelani-mounted')).toBe('/art/sprites/unique/noelani-mounted.png')
    expect(customSheetUrl('unique', 'noelani-mounted')).toBe('/art/sprites/custom/unique/noelani-mounted.png')
  })
})

// Penelope's club is about twice her height (n), too big for a hero frame, so in battle she has a
// battle sheet with much bigger frames (unique/penelope-battle.png). Its "smash" row is her attack
// (the windup smash) and its "bodyguard" row is her guarding pose.
describe('Penelope in battle', () => {
  const penelope = { ...makeTestUnit({ look: { gender: 'female', skin: 'pale', hair: 'spiky', hairColor: 'red' } }), uniqueHeroId: 'penelope' as const }

  it('fights in her battle sheet, with the club twice her height', () => {
    expect(spriteLayersFor(penelope, null)).toEqual([{ kind: 'unique', id: 'penelope-battle' }])
  })

  it('plays her windup smash for a normal attack, and casts like everyone', () => {
    expect(attackRowFor(penelope, 'attacks', weaponRows)).toBe('smash')
    expect(attackRowFor(penelope, 'casts Heal', weaponRows)).toBe('cast')
  })

  it('keeps her standing sheet for her round portrait', () => {
    expect(unitPortraitLayers(penelope, null)).toEqual([{ kind: 'unique', id: 'penelope' }])
  })

  it('has every row her battle sheet plays drawn on it (layout.json)', () => {
    expect(LAYOUT.battleSheets?.['penelope-battle']?.rows).toEqual(['idle', 'walk', 'smash', 'bodyguard', 'cast'])
    expect(LAYOUT.unique).toContain('penelope')
  })
})
