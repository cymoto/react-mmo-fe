import { describe, expect, it } from 'vitest'
import { makeTestUnit } from '../../battle/tests/testUnit'
import { attackRowFor, GUARD_ROW, standingRowFor } from '../attackRows'
import { rowsOf, type SpriteLayout } from '../spriteSheets'
import type { GearId } from '../../gear/gear'
import layoutFile from '../../../public/art/sprites/layout.json'

/** The real layout, written by scripts/draw-sprite-sheets.mjs. */
const layout: SpriteLayout & typeof layoutFile = layoutFile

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

// The fight card asks the sheets for the row this picks. Checked against the real layout.json,
// so a weapon naming a row the sheets don't have shows up here, not as a blank picture.
describe('attack rows with the real sprite layout', () => {
  const realRows = Object.fromEntries(layout.weapons.map((weapon) => [weapon.id, weapon.row]))

  it('every weapon plays a row that the hero sheets have', () => {
    for (const weapon of layout.weapons) {
      const row = attackRowFor(makeTestUnit({ weapon: weapon.id as GearId }), 'attacks', realRows)
      expect(rowsOf(layout, 'weapons'), `${weapon.id} plays "${row}"`).toContain(row)
    }
  })

  it('every enemy plays a row its own sheet has, for its attack and for the dragon breath', () => {
    for (const kind of layout.enemies) {
      const enemy = makeTestUnit({ side: 'enemy', kind })
      expect(rowsOf(layout, 'enemies', kind)).toContain(attackRowFor(enemy, 'attacks', realRows))
    }
    const dragon = makeTestUnit({ side: 'enemy', kind: 'dragon' })
    expect(rowsOf(layout, 'enemies', 'dragon')).toContain(attackRowFor(dragon, 'breathes fire', realRows))
  })
})

// Penelope's Bodyguard pose: she stands in it on the board while she guards someone, and plays it on
// the fight card when she leaps in front of the ally to take the hit.
describe('the Bodyguard row', () => {
  const penelope = makeTestUnit({ uniqueHeroId: 'penelope' })

  it('her smash plays her battle sheet’s smash row, a row that sheet has', () => {
    expect(attackRowFor(penelope, 'attacks', {})).toBe('smash')
    expect(rowsOf(layout, 'unique', 'penelope-battle')).toContain('smash')
  })

  it('her battle sheet has it', () => {
    expect(rowsOf(layout, 'unique', 'penelope-battle')).toContain(GUARD_ROW)
  })

  it('she stands in it on the board while she guards someone, and walks or idles otherwise', () => {
    expect(standingRowFor({ ...penelope, guarding: 'ally' }, false)).toBe(GUARD_ROW)
    expect(standingRowFor(penelope, false)).toBe('idle')
    expect(standingRowFor(penelope, true)).toBe('walk')
    expect(standingRowFor({ ...penelope, guarding: 'ally' }, true)).toBe('walk')
  })

  it('the ally she guards stands as usual', () => {
    expect(standingRowFor(makeTestUnit({ guardedBy: 'pen' }), false)).toBe('idle')
  })
})
