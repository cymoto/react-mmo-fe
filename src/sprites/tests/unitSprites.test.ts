import { describe, expect, it } from 'vitest'
import { makeTestUnit } from '../../battle/tests/testUnit'
import { attackRowFor, isDrawnFacingRight, spriteLayersFor } from '../unitSprites'

const weaponRows = { 'short-sword': 'swing', 'hunting-bow': 'shoot-bow', musket: 'shoot-gun', 'oak-staff': 'cast' }

describe('spriteLayersFor', () => {
  it('a hero is the body, then their armor, then the weapon in their hand', () => {
    const hero = makeTestUnit({ weapon: 'short-sword' })
    expect(spriteLayersFor(hero, 'plate-armor')).toEqual([
      { kind: 'body' },
      { kind: 'armor', id: 'plate-armor' },
      { kind: 'weapons', id: 'short-sword' },
    ])
  })

  it('leaves out the armor or weapon a hero has none of', () => {
    expect(spriteLayersFor(makeTestUnit(), null)).toEqual([{ kind: 'body' }])
  })

  it('an enemy is its own whole sheet, by its kind', () => {
    const skeleton = makeTestUnit({ side: 'enemy', kind: 'skeleton_archer' })
    expect(spriteLayersFor(skeleton, null)).toEqual([{ kind: 'enemies', id: 'skeleton_archer' }])
  })
})

describe('attackRowFor', () => {
  it("a hero's normal attack plays their weapon's row: swing, shoot-bow, shoot-gun or cast", () => {
    expect(attackRowFor(makeTestUnit({ weapon: 'hunting-bow' }), 'attacks', weaponRows)).toBe('shoot-bow')
    expect(attackRowFor(makeTestUnit({ weapon: 'musket' }), 'attacks', weaponRows)).toBe('shoot-gun')
    expect(attackRowFor(makeTestUnit({ weapon: 'short-sword' }), 'attacks', weaponRows)).toBe('swing')
    expect(attackRowFor(makeTestUnit({ weapon: null }), 'attacks', weaponRows)).toBe('swing')
  })

  it('swings a weapon that names no row of its own', () => {
    expect(attackRowFor(makeTestUnit({ weapon: 'short-sword' }), 'attacks', {})).toBe('swing')
  })

  it('a hero casting a spell or miracle plays the cast row', () => {
    expect(attackRowFor(makeTestUnit({ weapon: 'short-sword' }), 'casts Heal', weaponRows)).toBe('cast')
  })

  it('an enemy always plays its attack row', () => {
    expect(attackRowFor(makeTestUnit({ side: 'enemy', kind: 'skeleton' }), 'drains life', weaponRows)).toBe('attack')
  })

  it('the dragon plays its breathe row for its flame breath, and its attack row for its claws', () => {
    const dragon = makeTestUnit({ side: 'enemy', kind: 'dragon' })
    expect(attackRowFor(dragon, 'breathes fire', weaponRows)).toBe('breathe')
    expect(attackRowFor(dragon, 'attacks', weaponRows)).toBe('attack')
  })
})

describe('troops and bandits (units that carry their outfit)', () => {
  it('a troop is drawn like a hero, in the armor and weapon of its outfit', () => {
    const rifleman = makeTestUnit({ id: 'troop-rifleman-1', kind: 'rifleman', weapon: 'musket', outfit: { armor: 'combat-suit', weapon: 'musket' } })
    expect(spriteLayersFor(rifleman, null)).toEqual([
      { kind: 'body' },
      { kind: 'armor', id: 'combat-suit' },
      { kind: 'weapons', id: 'musket' },
    ])
  })

  it('a bandit is drawn with the hero layers too, not a sheet of its own, in its bandit armor', () => {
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
})
