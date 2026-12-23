/**
 * AI archetypes (src/config/aiArchetypes.ts): named bundles of how an enemy
 * moves, who it goes after and how many it hits. These tests check the
 * bundles themselves, and that every enemy and boss in enemies.ts picks one
 * that fits its stats.
 */
import { describe, expect, it } from 'vitest'
import {
  AI_ARCHETYPES,
  AI_ARCHETYPE_IDS,
  HIT_STYLES,
  MOBILE_MIN_MOVE,
  MOVEMENT_STYLES,
  TARGET_STYLES,
  archetypeName,
  archetypeTags,
  behaves,
  type AiArchetypeId,
} from '../aiArchetypes'
import { BOSSES, ENEMIES, type EnemyStats } from '../enemies'

/** Every enemy kind, and every boss as the battle builds it (a boss starts from a plain skeleton). */
const EVERY_ENEMY: [string, EnemyStats][] = [
  ...Object.entries(ENEMIES),
  ...Object.entries(BOSSES).map(([villain, stats]): [string, EnemyStats] => [villain, { ...ENEMIES.skeleton, ...stats }]),
]

/** The enemies whose archetype has this kind of part, like every 'area' hitter. */
function enemiesWhere(test: (archetype: (typeof AI_ARCHETYPES)[AiArchetypeId]) => boolean): [string, EnemyStats][] {
  return EVERY_ENEMY.filter(([, stats]) => test(AI_ARCHETYPES[stats.archetype]))
}

/** Abilities whose hit catches more than one hero. */
const AREA_ABILITIES = ['splash', 'blast', 'flameBreath']

describe('the archetypes', () => {
  it('each has a plain description and only known parts', () => {
    for (const id of AI_ARCHETYPE_IDS) {
      const archetype = AI_ARCHETYPES[id]
      expect(archetype.description.length).toBeGreaterThan(10)
      expect(MOVEMENT_STYLES[archetype.movement]).toBeDefined()
      expect(TARGET_STYLES[archetype.target]).toBeDefined()
      expect(HIT_STYLES[archetype.hits]).toBeDefined()
    }
  })

  it('every part says what it means for the AI', () => {
    for (const part of [...Object.values(MOVEMENT_STYLES), ...Object.values(TARGET_STYLES), ...Object.values(HIT_STYLES)]) {
      expect(part.label.length).toBeGreaterThan(0)
      expect(part.meaning.length).toBeGreaterThan(10)
    }
  })

  it('are named after their parts, like "Mobile, Attacks Weak, Single Target"', () => {
    expect(archetypeName('raider')).toBe('Mobile, Attacks Weak, Single Target')
    expect(archetypeName('dragon')).toBe('Steady, Attacks Biggest Group, Area')
  })

  it('no two archetypes have the same parts', () => {
    const names = AI_ARCHETYPE_IDS.map(archetypeName)
    expect(new Set(names).size).toBe(names.length)
  })
})

describe('archetypeTags', () => {
  it('is the AI tags its parts bring, like hunter for "Attacks Weak"', () => {
    expect(archetypeTags('raider')).toEqual(['hunter'])
    expect(archetypeTags('guard')).toEqual(['guardian'])
    expect(archetypeTags('shooter')).toEqual(['skirmisher'])
    expect(archetypeTags('charger')).toEqual(['charger'])
    expect(archetypeTags('dragon')).toEqual(['crowd_hunter'])
  })

  it('adds the extra tags after the archetype’s own, without repeats', () => {
    expect(archetypeTags('raider', ['coward'])).toEqual(['hunter', 'coward'])
    expect(archetypeTags('guard', ['guardian', 'coward'])).toEqual(['guardian', 'coward'])
  })

  it('is the plain brute tag when the parts and extras bring none', () => {
    expect(archetypeTags('brawler')).toEqual(['brute'])
    expect(archetypeTags('brawler', ['sentry'])).toEqual(['sentry'])
  })
})

describe('behaves', () => {
  it('gives a stat block line its archetype and the tags that go with it', () => {
    expect(behaves('raider', ['coward'])).toEqual({ archetype: 'raider', tags: ['hunter', 'coward'] })
  })
})

describe('every enemy and boss', () => {
  it('has an archetype', () => {
    for (const [, stats] of EVERY_ENEMY) expect(AI_ARCHETYPE_IDS).toContain(stats.archetype)
  })

  it('has its archetype’s tags first, so its AI does what the archetype says', () => {
    for (const [, stats] of EVERY_ENEMY) {
      const own = archetypeTags(stats.archetype)
      if (own[0] !== 'brute') expect(stats.tags.slice(0, own.length)).toEqual(own)
    }
  })

  it('the drakes and the chaos siren are "Mobile, Attacks Weak, Single Target"', () => {
    for (const kind of ['fire_drake', 'ice_drake', 'poison_drake', 'chaos_siren']) expect(ENEMIES[kind].archetype).toBe('raider')
    expect(ENEMIES.chaos_siren.tags).toEqual(['hunter', 'coward'])
  })

  it('Naeruhn the dragon is "Attacks Biggest Group, Area"', () => {
    expect(BOSSES.Naeruhn.archetype).toBe('dragon')
  })

  it('a Mobile one moves at least MOBILE_MIN_MOVE tiles a turn, or flies', () => {
    for (const [kind, stats] of enemiesWhere((a) => a.movement === 'mobile')) {
      expect(stats.move >= MOBILE_MIN_MOVE || stats.flies === true, kind).toBe(true)
    }
  })

  it('an Area one has an ability that hits a group, and every such ability goes with an Area archetype', () => {
    for (const [kind, stats] of EVERY_ENEMY) {
      const hasAreaAbility = AREA_ABILITIES.includes(stats.ability?.kind ?? '')
      expect(AI_ARCHETYPES[stats.archetype].hits === 'area', kind).toBe(hasAreaAbility)
    }
  })

  it('a healer knows Heal, and everyone who knows Heal is a healer', () => {
    for (const [kind, stats] of EVERY_ENEMY) {
      expect(AI_ARCHETYPES[stats.archetype].target === 'heals', kind).toBe(stats.spells.includes('heal'))
    }
  })
})
