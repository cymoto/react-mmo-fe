/**
 * The three drakes: small winged flyers that hunt the weakest hero.
 * Fire drake: a fiery (magic) bite. Ice drake: a frost bite that slows.
 * Poison drake: a bite that poisons, like the giant spider's.
 */
import { describe, expect, it } from 'vitest'
import { ENEMY_ATTACK_EFFECTS, EFFECTS } from '../../../config/effects'
import { ENEMIES } from '../../../config/enemies'
import { infoSections } from '../../../info/encyclopedia'

const DRAKES = ['fire_drake', 'ice_drake', 'poison_drake']

describe('the drakes', () => {
  it('are melee flyers that hunt the hero easiest to kill', () => {
    for (const kind of DRAKES) {
      expect(ENEMIES[kind]).toMatchObject({ range: 1, flies: true })
      expect(ENEMIES[kind].tags).toContain('hunter')
    }
  })

  it('each bite their own way', () => {
    expect(ENEMIES.fire_drake).toMatchObject({ name: 'Fire drake', attackKind: 'magic', ability: null })
    expect(ENEMIES.fire_drake.spellPower).toBeGreaterThan(0)
    expect(ENEMIES.ice_drake).toMatchObject({ name: 'Ice drake', attackKind: 'magic', ability: { kind: 'slow' } })
    expect(ENEMIES.poison_drake).toMatchObject({ name: 'Poison drake', attackKind: 'physical', ability: { kind: 'poison' } })
  })

  it('show a fire, frost or venom bite in the fight card, played on the target', () => {
    expect(ENEMY_ATTACK_EFFECTS.fire_drake).toBe('flame-bite')
    expect(ENEMY_ATTACK_EFFECTS.ice_drake).toBe('frost-bite')
    expect(ENEMY_ATTACK_EFFECTS.poison_drake).toBe('venom-bite')
    for (const effect of ['flame-bite', 'frost-bite', 'venom-bite'] as const) expect(EFFECTS[effect].motion).toBe('land')
  })

  it('say in the Info tab that they fly', () => {
    const enemies = infoSections().find((section) => section.id === 'enemies')!
    const drake = enemies.entries.find((entry) => entry.id === 'ice_drake')!
    expect(drake.facts).toContain('Flies over mountains and lakes, and can land on them')
    const skeleton = enemies.entries.find((entry) => entry.id === 'skeleton')!
    expect(skeleton.facts.some((fact) => fact.startsWith('Flies'))).toBe(false)
  })
})
