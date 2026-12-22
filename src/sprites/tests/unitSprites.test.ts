import { describe, expect, it } from 'vitest'
import { makeTestUnit } from '../../battle/tests/testUnit'
import { attackRowFor, spriteLayersFor } from '../unitSprites'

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
})
