import { describe, expect, it } from 'vitest'
import { makeTestUnit } from '../../battle/tests/testUnit'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { attackRowFor } from '../attackRows'
import { customSheetUrl, placeholderSheetUrl } from '../sheetUrls'
import { adventurerLayers, adventurerPortraitLayers, isDrawnFacingRight, spriteLayersFor, unitPortraitLayers } from '../unitSprites'

// A unique hero (like Noelani) is drawn from one whole sheet of her own, unique/<id>.png, cut like a
// hero sheet (the six hero rows) and facing right like the heroes. Her pistols are part of it.
const noelani = { ...makeTestUnit({ weapon: 'short-sword', look: { gender: 'female', skin: 'pale', hair: 'long', hairColor: 'blue' } }), uniqueHeroId: 'noelani' as const }
const weaponRows = { 'short-sword': 'swing', musket: 'shoot-gun' }

describe('a unique hero in battle', () => {
  it('is one whole sheet of her own, whatever look or weapon the unit carries', () => {
    expect(spriteLayersFor(noelani, 'plate-armor')).toEqual([{ kind: 'unique', id: 'noelani' }])
  })

  it('faces right like the heroes', () => {
    expect(isDrawnFacingRight(noelani)).toBe(true)
  })

  it('keeps her whole sheet for her round portrait (her pistols are drawn into it)', () => {
    expect(unitPortraitLayers(noelani, null)).toEqual([{ kind: 'unique', id: 'noelani' }])
  })

  it('shoots with both pistols (the shoot-gun row) for a normal attack, and casts with the cast row', () => {
    expect(attackRowFor(noelani, 'attacks', weaponRows)).toBe('shoot-gun')
    expect(attackRowFor(noelani, 'casts Heal', weaponRows)).toBe('cast')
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
})
