import { describe, expect, it } from 'vitest'
import { makeTestUnit } from '../../battle/tests/testUnit'
import { attackRowFor } from '../attackRows'

const weaponRows = { 'short-sword': 'swing', 'hunting-bow': 'shoot-bow', musket: 'shoot-gun', 'oak-staff': 'cast' }

describe('attackRowFor', () => {
  it("a hero's normal attack plays their weapon's row: swing, shoot-bow, shoot-gun or cast", () => {
    expect(attackRowFor(makeTestUnit({ weapon: 'hunting-bow' }), 'attacks', weaponRows)).toBe('shoot-bow')
    expect(attackRowFor(makeTestUnit({ weapon: 'musket' }), 'attacks', weaponRows)).toBe('shoot-gun')
    expect(attackRowFor(makeTestUnit({ weapon: 'short-sword' }), 'attacks', weaponRows)).toBe('swing')
    expect(attackRowFor(makeTestUnit({ weapon: null }), 'attacks', weaponRows)).toBe('swing')
  })

  it("a tiered weapon plays its plain weapon's row", () => {
    expect(attackRowFor(makeTestUnit({ weapon: 'hunting-bow@ruby' }), 'attacks', weaponRows)).toBe('shoot-bow')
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
