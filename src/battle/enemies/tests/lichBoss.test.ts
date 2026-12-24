/**
 * The Lich of Ehramast, the boss who raises the dead (see summon.ts), and
 * the thralls it raises: weak, shambling corpses.
 */
import { describe, expect, it } from 'vitest'
import piecesFile from '../../../quests/story/data/pieces.json'
import eventsFile from '../../../quests/story/data/events.json'
import { STORY, STORY_PROBLEMS } from '../../../quests/story/library'
import { isForVillain, villainOf } from '../../../quests/story/forVillain'
import type { StoryEvent } from '../../../quests/story/types'
import { ENEMY_ATTACK_EFFECTS } from '../../../config/effects'
import { MAX_LIVING_THRALLS, SUMMON_REACH, THRALLS_PER_TURN } from '../../../config/lich'
import { BOSS_PICTURES, BOSSES, ENEMIES, isEnemyKind, MINIONS_BY_TAG } from '../enemies'
import { enemyLineup } from '../../setup/enemyLineup'
import { bossUnit } from '../enemyUnits'

const LICH = 'Lich of Ehramast'

describe('the thrall', () => {
  const thrall = ENEMIES.thrall

  it('is a weak, slow melee enemy: less attack and defense than a plain skeleton', () => {
    expect(thrall.name).toBe('Thrall')
    expect(thrall.range).toBe(1)
    expect(thrall.attackKind).toBe('physical')
    expect(thrall.attack).toBeLessThan(ENEMIES.skeleton.attack)
    expect(thrall.defense).toBeLessThan(ENEMIES.skeleton.defense)
    expect(thrall.hp).toBeLessThan(ENEMIES.skeleton.hp)
    expect(thrall.move).toBeLessThan(ENEMIES.skeleton.move)
  })

  it('shambles at the nearest hero (the brawler archetype)', () => {
    expect(thrall.archetype).toBe('brawler')
  })
})

describe('the Lich of Ehramast', () => {
  const lich = bossUnit(LICH, 3, 0, { x: 7, y: 2 })

  it('is drawn as a lich of its own, casts from range and has a boss’s counter attack', () => {
    expect(BOSS_PICTURES[LICH]).toBe('lich')
    expect(lich.kind).toBe('lich')
    expect(lich.name).toBe(LICH)
    expect(lich.attackKind).toBe('magic')
    expect(lich.spellPower).toBeGreaterThan(0)
    expect(lich.attackRange).toBeGreaterThan(1)
    expect(lich.counterAttack).toBe(true)
    expect(BOSSES[LICH].archetype).toBe('shooter')
  })

  it('raises thralls with the numbers from src/config/lich.ts', () => {
    expect(lich.ability).toEqual({ kind: 'summon', summons: 'thrall', perTurn: THRALLS_PER_TURN, maxLiving: MAX_LIVING_THRALLS, reach: SUMMON_REACH, challengeRating: 1 })
    expect(THRALLS_PER_TURN).toBe(2)
  })

  it('raises its thralls at the quest’s challenge rating', () => {
    expect(bossUnit(LICH, 3, 0, { x: 7, y: 2 }, 4).ability).toMatchObject({ kind: 'summon', challengeRating: 4 })
  })

  it('throws dark orbs on the fight card', () => {
    expect(ENEMY_ATTACK_EFFECTS.lich).toBe('dark-orb')
  })
})

describe('the Lich’s quests', () => {
  it('can be rolled on the quest board, and the story files load without problems', () => {
    expect(STORY.villains).toContain(LICH)
    expect(STORY_PROBLEMS).toEqual([])
    // The last tag picks the minions (see setup.ts).
    expect(STORY.villainTags[LICH].at(-1)).toBe('lich')
  })

  it('can bring events of every enemy family there is', () => {
    expect([...STORY.villainFamilies[LICH]].sort()).toEqual(Object.keys(piecesFile.families).sort())
    expect(STORY.villainFamilies[LICH]).toContain('thralls')
  })

  it('brings thralls and a mix of other kinds as minions, all real enemy kinds', () => {
    const pool = MINIONS_BY_TAG.lich
    expect(pool).toContain('thrall')
    expect(new Set(pool.filter((kind) => kind !== 'thrall')).size).toBeGreaterThanOrEqual(3)
    for (const kind of pool) expect(isEnemyKind(kind)).toBe(true)
    expect(enemyLineup(STORY.villainTags[LICH], 3, {})).toContain('thrall')
  })

  it('has thrall events that only bring thralls, and only the Lich meets them', () => {
    const events = eventsFile.events as unknown as StoryEvent[]
    const thrallEvents = events.filter((event) => event.family === 'thralls')
    expect(thrallEvents.length).toBeGreaterThanOrEqual(2)
    const spawned = JSON.stringify(thrallEvents).match(/"spawn":"[a-z_]+"/g) ?? []
    expect(spawned.length).toBeGreaterThan(0)
    for (const step of spawned) expect(step).toBe('"spawn":"thrall"')
    for (const event of thrallEvents) {
      expect(isForVillain(event, villainOf(LICH, STORY))).toBe(true)
      expect(isForVillain(event, villainOf('Naeruhn', STORY))).toBe(false)
    }
  })
})
