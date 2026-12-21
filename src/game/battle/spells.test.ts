import { describe, expect, it } from 'vitest'
import { canCast, castOn, SPELLS } from './spells'
import { makeTestUnit } from './testUnit'

const mage = makeTestUnit({ id: 'a1', mp: 6, maxMp: 6, spellPower: 4, spells: ['firebolt'], tile: { x: 0, y: 0 } })
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', resistance: 1, hp: 12, maxHp: 12, tile: { x: 3, y: 0 } })

describe('canCast', () => {
  it('needs the spell, enough MP, a target of the right side, and the target in range', () => {
    expect(canCast(mage, 'firebolt', skeleton)).toBe(true)
    expect(canCast({ ...mage, mp: 2 }, 'firebolt', skeleton)).toBe(false)
    expect(canCast({ ...mage, spells: [] }, 'firebolt', skeleton)).toBe(false)
    expect(canCast(mage, 'firebolt', { ...skeleton, tile: { x: 4, y: 0 } })).toBe(false)
    expect(canCast(mage, 'firebolt', makeTestUnit({ id: 'a2', tile: { x: 1, y: 0 } }))).toBe(false)
  })

  it('miracles cost Divinity, and healing spells go on allies', () => {
    const priest = makeTestUnit({ id: 'a2', divinity: 4, maxDivinity: 4, spells: ['sunlight'] })
    const hurt = makeTestUnit({ id: 'a3', hp: 5, tile: { x: 1, y: 1 } })
    expect(canCast(priest, 'sunlight', hurt)).toBe(true)
    expect(canCast(priest, 'sunlight', { ...skeleton, tile: { x: 1, y: 0 } })).toBe(false)
    expect(canCast({ ...priest, divinity: 2 }, 'sunlight', hurt)).toBe(false)
  })
})

describe('castOn', () => {
  it('Firebolt does magic damage and costs MP', () => {
    const result = castOn(mage, 'firebolt', skeleton)
    expect(result.caster.mp).toBe(6 - SPELLS.firebolt.cost)
    expect(result.target.hp).toBe(12 - (3 + 4 - 1))
    expect(result.line).toBe('Test casts Firebolt on Test for 6.')
  })

  it('Sunlight heals 2 plus 2 per miracle power, but not past max HP', () => {
    const priest = makeTestUnit({ name: 'Ada', divinity: 6, maxDivinity: 6, miraclePower: 3, spells: ['sunlight'] })
    const hurt = makeTestUnit({ id: 'a3', name: 'Bram', hp: 5, maxHp: 20 })
    expect(castOn(priest, 'sunlight', hurt).target.hp).toBe(13)
    expect(castOn(priest, 'sunlight', { ...hurt, hp: 18 }).target.hp).toBe(20)
    expect(castOn(priest, 'sunlight', hurt).line).toBe('Ada casts Sunlight on Bram and heals 8.')
  })

  it('a caster healing themselves gets the heal and pays the cost on the same unit', () => {
    const priest = makeTestUnit({ hp: 5, divinity: 6, maxDivinity: 6, miraclePower: 3, spells: ['sunlight'] })
    const result = castOn(priest, 'sunlight', priest)
    expect(result.target.hp).toBe(13)
    expect(result.target.divinity).toBe(3)
  })
})
