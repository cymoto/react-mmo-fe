/**
 * Checks on the golems' stat blocks (src/config/enemies.ts). n asked for rock
 * golems that are tougher than every other enemy but much less agile, so slow
 * that they never use bows.
 */
import { describe, expect, it } from 'vitest'
import { ENEMIES } from '../enemies'

const GOLEM_KINDS = ['golem', 'golem_guardian', 'golem_gunner']

/** Every enemy kind that isn't a golem. */
const otherKinds = Object.keys(ENEMIES).filter((kind) => !GOLEM_KINDS.includes(kind))

describe('golems', () => {
  it('are real enemy kinds', () => {
    for (const kind of GOLEM_KINDS) expect(ENEMIES[kind]).toBeDefined()
  })

  it('have more defense (toughness) than any other enemy', () => {
    const toughestOther = Math.max(...otherKinds.map((kind) => ENEMIES[kind].defense))
    for (const kind of GOLEM_KINDS) expect(ENEMIES[kind].defense).toBeGreaterThan(toughestOther)
  })

  it('have very low agility (0 or 1)', () => {
    for (const kind of GOLEM_KINDS) expect(ENEMIES[kind].agility).toBeLessThanOrEqual(1)
  })

  it('never use a bow', () => {
    for (const kind of GOLEM_KINDS) {
      expect(ENEMIES[kind].enemyClass).not.toBe('archer')
      expect(ENEMIES[kind].weaponArt ?? '').not.toMatch(/bow/)
    }
  })

  it('give each golem its own role: a brute, a guardian and a gunner', () => {
    expect(ENEMIES.golem.tags).toContain('brute')
    expect(ENEMIES.golem_guardian).toMatchObject({ enemyClass: 'tank', tags: ['guardian'] })
    expect(ENEMIES.golem_gunner).toMatchObject({ enemyClass: 'rifleman', cantMoveAndShoot: true })
  })
})
