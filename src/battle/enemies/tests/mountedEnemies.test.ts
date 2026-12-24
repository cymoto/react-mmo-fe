/**
 * Undead knights and the mounted enemies: undead knights on horses, skeletons
 * on horses and trolls on elephant-like beasts. Riders get MOUNTED_EXTRA_MOVE
 * more tiles of move than they'd walk on foot.
 */
import { describe, expect, it } from 'vitest'
import { DEFAULT_MINIONS, ENEMIES, FOOT_MOVE, MINIONS_BY_TAG, MOUNTED_EXTRA_MOVE } from '../enemies'
import { enemyUnit } from '../enemyUnits'

// The chaos siren rides too (a black pegasus).
const MOUNTED = ['mounted_undead_knight', 'mounted_skeleton', 'mounted_troll', 'chaos_siren']

describe('undead knights and mounted enemies', () => {
  it('are all real enemy kinds', () => {
    for (const kind of ['undead_knight', ...MOUNTED]) expect(ENEMIES[kind], kind).toBeDefined()
  })

  it('an undead knight is a slow, very tough tank that hits back', () => {
    const knight = ENEMIES.undead_knight
    expect(knight.enemyClass).toBe('tank')
    expect(knight.hp).toBeGreaterThan(ENEMIES.armored_skeleton.hp)
    expect(knight.defense).toBeGreaterThan(ENEMIES.armored_skeleton.defense)
    expect(knight.move).toBeLessThanOrEqual(2)
    expect(knight.counterAttack).toBe(true)
  })

  it.each(MOUNTED)('a %s moves MOUNTED_EXTRA_MOVE more than it would on foot', (kind) => {
    expect(ENEMIES[kind].move).toBe(FOOT_MOVE[kind] + MOUNTED_EXTRA_MOVE)
    expect(enemyUnit(kind, 'e1', { x: 6, y: 0 }).moveRange).toBe(FOOT_MOVE[kind] + MOUNTED_EXTRA_MOVE)
  })

  it('mounted riders move further than every enemy on foot', () => {
    const onFoot = Object.keys(ENEMIES).filter((kind) => !MOUNTED.includes(kind))
    const fastestOnFoot = Math.max(...onFoot.map((kind) => ENEMIES[kind].move))
    for (const kind of MOUNTED) expect(ENEMIES[kind].move, kind).toBeGreaterThan(fastestOnFoot)
  })

  it('a mounted undead knight hunts the easiest adventurer to kill', () => {
    expect(ENEMIES.mounted_undead_knight.tags).toContain('hunter')
    expect(enemyUnit('mounted_undead_knight', 'e1', { x: 6, y: 0 }).ai?.tags).toContain('hunter')
  })

  it('a mounted skeleton is lighter and faster than a mounted troll, which is bigger and hits harder', () => {
    const skeleton = ENEMIES.mounted_skeleton
    const troll = ENEMIES.mounted_troll
    expect(skeleton.move).toBeGreaterThan(troll.move)
    expect(skeleton.hp).toBeLessThan(troll.hp)
    expect(troll.attack).toBeGreaterThan(skeleton.attack)
  })

  it('all four show up beside some villain in quests', () => {
    const fighting = new Set([...Object.values(MINIONS_BY_TAG).flat(), ...DEFAULT_MINIONS])
    for (const kind of ['undead_knight', ...MOUNTED]) expect(fighting.has(kind), kind).toBe(true)
  })
})
