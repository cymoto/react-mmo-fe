/**
 * Automatons: Dr Warmachine's brass-and-steel robots. They come in the same
 * four fighting roles as the skeletons (a sword, a bow, a musket, a mortar),
 * but they're built a bit tougher, roll slowly on their ball, and hardly dodge.
 */
import { describe, expect, it } from 'vitest'
import { ENEMY_ATTACK_EFFECTS } from '../../../config/effects'
import { ENEMIES, MINIONS_BY_TAG } from '../enemies'
import { enemyLineup } from '../../setup/enemyLineup'

/** Each automaton kind, with the skeleton kind it mirrors. */
const PAIRS = [
  ['automaton', 'skeleton'],
  ['automaton_archer', 'skeleton_archer'],
  ['automaton_rifleman', 'skeleton_rifleman'],
  ['automaton_mortarman', 'skeleton_mortarman'],
] as const

describe('automatons', () => {
  it.each(PAIRS)('%s plays the same role, with the same weapon, as the %s', (automaton, skeleton) => {
    expect(ENEMIES[automaton].enemyClass).toBe(ENEMIES[skeleton].enemyClass)
    expect(ENEMIES[automaton].weaponArt).not.toBeNull()
    expect(ENEMIES[automaton].range).toBe(ENEMIES[skeleton].range)
    expect(ENEMY_ATTACK_EFFECTS[automaton]).toBe(ENEMY_ATTACK_EFFECTS[skeleton])
  })

  it('shoots the same guns and bows as the skeletons, but swings a clean steel sword, not a rusty one', () => {
    for (const kind of ['archer', 'rifleman', 'mortarman']) {
      expect(ENEMIES[`automaton_${kind}`].weaponArt).toBe(ENEMIES[`skeleton_${kind}`].weaponArt)
    }
    expect(ENEMIES.automaton.weaponArt).toBe('gear/short-sword')
  })

  it.each(PAIRS)('%s is tougher, slower and dodges less than the %s', (automaton, skeleton) => {
    expect(ENEMIES[automaton].hp).toBeGreaterThan(ENEMIES[skeleton].hp)
    expect(ENEMIES[automaton].defense).toBeGreaterThan(ENEMIES[skeleton].defense)
    expect(ENEMIES[automaton].move).toBeLessThanOrEqual(ENEMIES[skeleton].move)
    expect(ENEMIES[automaton].agility).toBeLessThanOrEqual(ENEMIES[skeleton].agility)
  })

  it('fight for the machines villain (Dr Warmachine), and nobody else is in that lineup', () => {
    const machines = MINIONS_BY_TAG.machines
    expect(machines.length).toBeGreaterThan(0)
    for (const kind of machines) expect(kind.startsWith('automaton')).toBe(true)
    for (const [kind] of PAIRS) expect(machines).toContain(kind)
  })

  it('make up the whole battle lineup for a villain tagged machines', () => {
    const lineup = enemyLineup(['villain', 'machines'], 4, {})
    expect(lineup).toHaveLength(5)
    for (const kind of lineup) expect(kind.startsWith('automaton')).toBe(true)
  })
})
