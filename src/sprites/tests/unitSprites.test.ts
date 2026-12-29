import { describe, expect, it } from 'vitest'
import { makeTestUnit } from '../../battle/tests/testUnit'
import { DEFAULT_HERO_LOOK, type HeroLook } from '../../heroes/heroLook'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { defaultCaptainUnit, navyRiflemanUnit, sailorUnit } from '../../battle/boarding/deckCrew'
import { enemyUnit } from '../../battle/enemies/enemyUnits'
import { attackRowFor } from '../attackRows'
import { adventurerLayers, heroLayers, isDrawnFacingRight, portraitLayers, spriteLayersFor, unitPortraitLayers } from '../unitSprites'

const weaponRows = { 'short-sword': 'swing', 'hunting-bow': 'shoot-bow', musket: 'shoot-gun', 'oak-staff': 'cast' }

const LOOK: HeroLook = { gender: 'female', skin: 'brown', hair: 'bob', hairColor: 'teal' }

describe('spriteLayersFor', () => {
  it('a hero is their body, then their open-faced armor, then their hair, then the weapon in their hand', () => {
    const hero = makeTestUnit({ weapon: 'short-sword', look: LOOK })
    expect(spriteLayersFor(hero, 'plate-armor')).toEqual([
      { kind: 'body', id: 'female-brown' },
      { kind: 'heroArmor', id: 'plate-armor' },
      { kind: 'hair', id: 'bob-teal' },
      { kind: 'weapons', id: 'short-sword' },
    ])
  })

  it("draws tiered gear from that tier's own sheet (its tips, edges and trim are drawn in the tier's color)", () => {
    const hero = makeTestUnit({ weapon: 'short-sword@gold', look: LOOK })
    expect(spriteLayersFor(hero, 'plate-armor@sapphire')).toEqual([
      { kind: 'body', id: 'female-brown' },
      { kind: 'heroArmor', id: 'plate-armor@sapphire' },
      { kind: 'hair', id: 'bob-teal' },
      { kind: 'weapons', id: 'short-sword@gold' },
    ])
  })

  it('never tints a layer: the tier is in the sheet itself', () => {
    const layers = heroLayers(LOOK, 'plate-armor@ruby', 'dagger@onyx')
    expect(layers.every((layer) => !('tint' in layer))).toBe(true)
  })

  it('draws tiered armor on a troop from its plain sheet (helmeted armor has no tier sheets)', () => {
    const guard = makeTestUnit({ kind: 'guard', weapon: 'musket@silver', outfit: { armor: 'plate-armor', weapon: 'musket' } })
    expect(spriteLayersFor(guard, 'plate-armor@silver')).toEqual([
      { kind: 'body' },
      { kind: 'armor', id: 'plate-armor' },
      { kind: 'weapons', id: 'musket@silver' },
    ])
  })

  it('leaves out the armor or weapon a hero has none of, but never their body or hair', () => {
    expect(spriteLayersFor(makeTestUnit({ look: LOOK }), null)).toEqual([
      { kind: 'body', id: 'female-brown' },
      { kind: 'hair', id: 'bob-teal' },
    ])
  })

  it('a hero from a battle saved before looks is drawn in the default look, still with no helmet', () => {
    const saved = makeTestUnit({ weapon: 'short-sword' })
    expect(spriteLayersFor(saved, 'plate-armor')).toEqual(heroLayers(DEFAULT_HERO_LOOK, 'plate-armor', 'short-sword'))
    expect(spriteLayersFor(saved, 'plate-armor')).toContainEqual({ kind: 'heroArmor', id: 'plate-armor' })
  })

  it('an enemy is its own whole sheet, by its kind', () => {
    const skeleton = makeTestUnit({ side: 'enemy', kind: 'skeleton_archer' })
    expect(spriteLayersFor(skeleton, null)).toEqual([{ kind: 'enemies', id: 'skeleton_archer' }])
  })
})

describe('unitPortraitLayers', () => {
  it("is a hero's battle layers with the weapon left out", () => {
    const hero = makeTestUnit({ weapon: 'short-sword', look: LOOK })
    expect(unitPortraitLayers(hero, 'plate-armor')).toEqual(portraitLayers(LOOK, 'plate-armor'))
  })

  it("is a troop's plain body and armor, with no weapon", () => {
    const guard = makeTestUnit({ kind: 'guard', weapon: 'lance-and-shield', outfit: { armor: 'plate-armor', weapon: 'lance-and-shield' } })
    expect(unitPortraitLayers(guard, null)).toEqual([{ kind: 'body' }, { kind: 'armor', id: 'plate-armor' }])
  })
})

describe('the same hero outside battle (from the adventurer)', () => {
  const adventurer = makeTestAdventurer({ look: LOOK, gear: { armor: 'mage-robe', weapon: 'oak-staff' } })

  it("is drawn from the same layers as their battle unit: body, armor, hair and weapon", () => {
    expect(adventurerLayers(adventurer)).toEqual([
      { kind: 'body', id: 'female-brown' },
      { kind: 'heroArmor', id: 'mage-robe' },
      { kind: 'hair', id: 'bob-teal' },
      { kind: 'weapons', id: 'oak-staff' },
    ])
  })

  it('leaves the weapon out for a portrait', () => {
    expect(portraitLayers(adventurer.look, adventurer.gear.armor)).toEqual([
      { kind: 'body', id: 'female-brown' },
      { kind: 'heroArmor', id: 'mage-robe' },
      { kind: 'hair', id: 'bob-teal' },
    ])
  })
})

describe('troops and bandits (units that carry their outfit)', () => {
  it('a troop is the plain body, then the armor and weapon of its outfit (helmet and all, no look)', () => {
    const rifleman = makeTestUnit({ id: 'troop-rifleman-1', kind: 'rifleman', weapon: 'musket', outfit: { armor: 'combat-suit', weapon: 'musket' } })
    expect(spriteLayersFor(rifleman, null)).toEqual([
      { kind: 'body' },
      { kind: 'armor', id: 'combat-suit' },
      { kind: 'weapons', id: 'musket' },
    ])
  })

  it('a bandit is drawn with the plain body and layers too, not a sheet of its own, in its bandit armor', () => {
    const bandit = makeTestUnit({ side: 'enemy', kind: 'bandit_archer', outfit: { armor: 'bandit-scout-wrap', weapon: 'hunting-bow' } })
    expect(spriteLayersFor(bandit, null)).toEqual([
      { kind: 'body' },
      { kind: 'armor', id: 'bandit-scout-wrap' },
      { kind: 'weapons', id: 'hunting-bow' },
    ])
  })

  it("a bandit from a battle saved before bandit armor (still in player armor) is drawn in its kind's bandit armor", () => {
    const saved = makeTestUnit({ side: 'enemy', kind: 'bandit_musketeer', outfit: { armor: 'combat-suit', weapon: 'musket' } })
    expect(spriteLayersFor(saved, null)).toContainEqual({ kind: 'armor', id: 'bandit-shadow-suit' })
    // Even if the screen passes the saved outfit's armor along as the unit's gear.
    expect(spriteLayersFor(saved, 'combat-suit')).toContainEqual({ kind: 'armor', id: 'bandit-shadow-suit' })
  })

  it("a bandit's attack plays its weapon's row, as the hero layers have no attack row", () => {
    const bandit = makeTestUnit({ side: 'enemy', kind: 'bandit_archer', outfit: { armor: 'bandit-scout-wrap', weapon: 'hunting-bow' } })
    expect(attackRowFor(bandit, 'attacks', weaponRows)).toBe('shoot-bow')
  })

  it('heroes, troops and bandits are drawn facing right; enemies with their own sheet face left', () => {
    expect(isDrawnFacingRight(makeTestUnit())).toBe(true)
    expect(isDrawnFacingRight(makeTestUnit({ side: 'enemy', outfit: { armor: null, weapon: 'short-sword' } }))).toBe(true)
    expect(isDrawnFacingRight(makeTestUnit({ side: 'enemy', kind: 'skeleton' }))).toBe(false)
  })

  it('the default captain is on your side but has a whole sheet of his own (facing left, like the Pirate Captain)', () => {
    const captain = defaultCaptainUnit('s1')
    expect(spriteLayersFor(captain, null)).toEqual([{ kind: 'enemies', id: 'navy_captain' }])
    expect(isDrawnFacingRight(captain)).toBe(false)
    expect(attackRowFor(captain, 'attacks', weaponRows)).toBe('attack')
  })

  it('the deck crews have sheets of their own: your navy riflemen and sailors, and the pirate riflemen and deckhands (facing left)', () => {
    const tile = { x: 0, y: 0 }
    const crews = [navyRiflemanUnit(1, tile), sailorUnit('sailor-1', tile), enemyUnit('pirate_rifleman', 'p1', tile, 1), enemyUnit('pirate_deckhand', 'p2', tile, 1)]
    expect(crews.map((unit) => spriteLayersFor(unit, null))).toEqual([
      [{ kind: 'enemies', id: 'navy_rifleman' }],
      [{ kind: 'enemies', id: 'navy_sailor' }],
      [{ kind: 'enemies', id: 'pirate_rifleman' }],
      [{ kind: 'enemies', id: 'pirate_deckhand' }],
    ])
    expect(crews.every((unit) => !isDrawnFacingRight(unit))).toBe(true)
    expect(crews.every((unit) => attackRowFor(unit, 'attacks', weaponRows) === 'attack')).toBe(true)
  })
})
