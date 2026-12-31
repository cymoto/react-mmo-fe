import { describe, expect, it } from 'vitest'
import { EFFECTS, EFFECT_IDS } from '../../../config/effects'
import { planSceneEffect, type EffectActor } from '../sceneEffects'
import type { SceneResult } from '../scenes'

// The fight card's jump top (JUMP_AT_MS in src/ui/battle/FightCard.tsx). Effects start there.
const JUMP = 350

/** A hero holding a weapon, or an enemy of a kind (enemies hold no weapon). */
const hero = (weapon: string | null, attackRange = 1): EffectActor => ({ weapon, kind: 'adventurer', attackRange })
const enemy = (kind: string, attackRange = 1): EffectActor => ({ weapon: null, kind, attackRange })

const hit = (unitId: string, amount = 4): SceneResult => ({ unitId, change: 'hit', amount })
const dodge = (unitId: string): SceneResult => ({ unitId, change: 'dodge', amount: 0 })
const healed = (unitId: string, amount = 5): SceneResult => ({ unitId, change: 'heal', amount })

/** A scene with just what the planner reads. */
const scene = (action: string, results: SceneResult[], actorId = 'a1') => ({ action, actorId, results })

describe('planSceneEffect: the dragon boss', () => {
  it('rakes a hero with a claw swipe', () => {
    const plan = planSceneEffect(scene('attacks', [hit('a1')], 'boss'), enemy('dragon'), JUMP)!
    expect(plan.effect).toBe('claw-swipe')
    expect(plan.motion).toBe('land')
  })

  it('breathes a stream of fire across to every hero it burns, each bursting into flame', () => {
    const plan = planSceneEffect(scene('breathes fire', [hit('a1'), hit('a2')], 'boss'), enemy('dragon'), JUMP)!
    expect(plan.effect).toBe('flame-breath')
    expect(plan.motion).toBe('beam')
    expect(plan.burst).toBe('fireball-burst')
    expect(plan.targets.map((target) => target.unitId)).toEqual(['a1', 'a2'])
  })
})

describe('planSceneEffect: normal attacks', () => {
  it('a melee attack is a slash on the target at the top of the jump', () => {
    const plan = planSceneEffect(scene('attacks', [hit('e1')]), hero('short-sword'), JUMP)!
    expect(plan).toMatchObject({ effect: 'slash', motion: 'land', startMs: JUMP, travelMs: 0, launch: null, burst: null })
    expect(plan.targets).toEqual([{ unitId: 'e1', dodged: false }])
  })

  it('a great hammer lands with a crack and a burst of dust on the target, at the moment it lands (passed in like the jump top)', () => {
    const plan = planSceneEffect(scene('attacks', [hit('e1')]), hero('great-hammer'), 1030)!
    expect(plan).toMatchObject({ effect: 'hammer-impact', motion: 'land', startMs: 1030, travelMs: 0 })
  })

  it('a bow shoots an arrow that travels from the attacker to the target', () => {
    const plan = planSceneEffect(scene('attacks', [hit('e1')]), hero('hunting-bow', 2), JUMP)!
    expect(plan).toMatchObject({ effect: 'arrow', motion: 'travel', startMs: JUMP })
    expect(plan.travelMs).toBe(EFFECTS.arrow.ms)
  })

  it('a musket fires a fast bullet with a muzzle flash at the attacker', () => {
    const plan = planSceneEffect(scene('attacks', [hit('e1')]), hero('musket', 4), JUMP)!
    expect(plan).toMatchObject({ effect: 'bullet', motion: 'travel', launch: 'muzzle-flash' })
    expect(plan.travelMs).toBeLessThan(EFFECTS.arrow.ms)
  })

  it('a mortar shell arcs and blows up where it lands', () => {
    const plan = planSceneEffect(scene('attacks', [hit('e1')]), hero('mortar', 10), JUMP)!
    expect(plan).toMatchObject({ arc: true, burst: 'blast' })
  })

  it('ranged enemies shoot by their kind: a bullet, a rock, ice or a dark orb', () => {
    const shotOf = (kind: string) => planSceneEffect(scene('attacks', [hit('a1')], 'e1'), enemy(kind, 3), JUMP)!
    expect(shotOf('skeleton_rifleman')).toMatchObject({ effect: 'bullet', launch: 'muzzle-flash' })
    expect(shotOf('rock_troll')).toMatchObject({ effect: 'rock', motion: 'travel', arc: true })
    expect(shotOf('ice_wizard')).toMatchObject({ effect: 'ice', motion: 'travel' })
    expect(shotOf('necromancer')).toMatchObject({ effect: 'dark-orb', motion: 'travel' })
  })

  it('a bone priest strikes with a holy flash on the target', () => {
    const plan = planSceneEffect(scene('attacks', [hit('a1')], 'e1'), enemy('bone_priest'), JUMP)!
    expect(plan).toMatchObject({ effect: 'holy-flash', motion: 'land' })
  })

  // Which effect a plain attack shows, by who attacks (the actor) and from what id.
  it.each([
    { name: 'a tiered bow shoots the same arrow as a copper one', actor: hero('hunting-bow@sapphire', 2), actorId: 'a1', effect: 'arrow' },
    { name: 'a hand crossbow shoots a bolt', actor: hero('hand-crossbow', 3), actorId: 'a1', effect: 'crossbow-bolt' },
    { name: 'throwing knives throw a knife', actor: hero('throwing-knives', 3), actorId: 'a1', effect: 'throwing-knife' },
    { name: 'a mortar fires a shell', actor: hero('mortar', 3), actorId: 'a1', effect: 'mortar-shell' },
    { name: 'a hero with no weapon punches (a slash)', actor: hero(null), actorId: 'a1', effect: 'slash' },
    { name: 'a skeleton archer shoots an arrow', actor: enemy('skeleton_archer', 3), actorId: 'e1', effect: 'arrow' },
    { name: 'any other enemy slashes', actor: enemy('skeleton'), actorId: 'e1', effect: 'slash' },
    { name: 'the boss slashes', actor: enemy('boss'), actorId: 'boss', effect: 'slash' },
    // A spearman reaches 2 squares with its spear, but it's still a melee poke.
    { name: 'a spearman pokes (a slash)', actor: enemy('spearman', 2), actorId: 'e1', effect: 'slash' },
  ])('$name', ({ actor, actorId, effect }) => {
    const target = actorId === 'a1' ? 'e1' : 'a1'
    expect(planSceneEffect(scene('attacks', [hit(target)], actorId), actor, JUMP)!.effect).toBe(effect)
  })
})

describe('planSceneEffect: dodges', () => {
  it('marks a dodged target, so a shot flies past it and nothing bursts on it', () => {
    const plan = planSceneEffect(scene('attacks', [dodge('e1')]), hero('hunting-bow', 2), JUMP)!
    expect(plan.targets).toEqual([{ unitId: 'e1', dodged: true }])
  })
})

describe('planSceneEffect: spells and miracles', () => {
  it('Firebolt travels to the target', () => {
    expect(planSceneEffect(scene('casts Firebolt', [hit('e1')]), hero('oak-staff'), JUMP)).toMatchObject({ effect: 'firebolt', motion: 'travel' })
  })

  it('Fireball travels to everyone it hit, then bursts on each', () => {
    const plan = planSceneEffect(scene('casts Fireball', [hit('e1'), hit('e2')]), hero('oak-staff'), JUMP)!
    expect(plan).toMatchObject({ effect: 'fireball', motion: 'travel', burst: 'fireball-burst' })
    expect(plan.targets.map((target) => target.unitId)).toEqual(['e1', 'e2'])
  })

  it('Lightning Bolt is a beam stretched from the caster to the target', () => {
    expect(planSceneEffect(scene('casts Lightning Bolt', [hit('e1')]), hero(null), JUMP)).toMatchObject({ effect: 'lightning', motion: 'beam' })
  })

  it('the helping spells and miracles land on whoever they helped', () => {
    const landing = (action: string, results: SceneResult[]) => planSceneEffect(scene(action, results), hero(null), JUMP)!
    expect(landing('casts Heal', [healed('a2')])).toMatchObject({ effect: 'heal', motion: 'land' })
    expect(landing('casts Barrier', [{ unitId: 'a2', change: 'shield', amount: 0 }])).toMatchObject({ effect: 'barrier', motion: 'land' })
    expect(landing('casts Haste', [{ unitId: 'a2', change: 'haste', amount: 0 }])).toMatchObject({ effect: 'haste', motion: 'land' })
    expect(landing('casts Revive', [healed('a2')])).toMatchObject({ effect: 'revive', motion: 'land' })
    expect(landing('casts Determination', [{ unitId: 'a2', change: 'determination', amount: 0 }])).toMatchObject({ effect: 'determination', motion: 'land' })
    expect(landing('casts Ice Wall', [hit('e1')])).toMatchObject({ effect: 'ice', motion: 'land' })
  })

  it('a spell the planner has never heard of shows nothing', () => {
    expect(planSceneEffect(scene('casts Meteor', [hit('e1')]), hero(null), JUMP)).toBeNull()
  })
})

describe('planSceneEffect: casting on yourself', () => {
  it('plays the effect over the caster, with nothing flying across', () => {
    const plan = planSceneEffect(scene('casts Heal', [healed('a1')]), hero('oak-staff'), JUMP)!
    expect(plan).toMatchObject({ effect: 'heal', motion: 'self', launch: null, travelMs: 0 })
    expect(plan.endMs).toBe(JUMP + EFFECTS.heal.ms)
  })

  it('keeps the usual motion when the spell reaches someone else', () => {
    expect(planSceneEffect(scene('casts Heal', [healed('a2')]), hero(null), JUMP)!.motion).not.toBe('self')
  })
})

describe('planSceneEffect: enemy abilities', () => {
  it('life drain sends a dark orb back from each target to the one draining', () => {
    const plan = planSceneEffect(scene('drains life', [hit('a1'), hit('a2')], 'e1'), enemy('wraith'), JUMP)!
    expect(plan).toMatchObject({ effect: 'dark-orb', motion: 'return' })
    expect(plan.targets).toHaveLength(2)
  })

  it('a powder keg blowing up is a blast on itself', () => {
    expect(planSceneEffect(scene('blows up', [hit('a1')], 'e1'), enemy('powder_keg'), JUMP)).toMatchObject({ effect: 'blast', motion: 'self' })
  })

  it('a bog slime regenerating glows like a heal', () => {
    expect(planSceneEffect(scene('regenerates', [healed('e1')], 'e1'), enemy('bog_slime'), JUMP)).toMatchObject({ effect: 'heal', motion: 'self' })
  })

  it('an action it has never heard of shows nothing', () => {
    expect(planSceneEffect(scene('dances', [hit('a1')], 'e1'), enemy('skeleton'), JUMP)).toBeNull()
  })
})

describe('planSceneEffect: timing', () => {
  it('a shot arrives after its travel time, then its burst plays, and then it ends', () => {
    const plan = planSceneEffect(scene('casts Fireball', [hit('e1')]), hero(null), JUMP)!
    expect(plan.arriveMs).toBe(JUMP + EFFECTS.fireball.ms)
    expect(plan.burstMs).toBe(EFFECTS['fireball-burst'].ms)
    expect(plan.endMs).toBe(plan.arriveMs + plan.burstMs)
  })

  it('an effect that lands arrives at once and plays for its own time', () => {
    const plan = planSceneEffect(scene('casts Heal', [healed('a2')]), hero(null), JUMP)!
    expect(plan.arriveMs).toBe(JUMP)
    expect(plan.endMs).toBe(JUMP + EFFECTS.heal.ms)
  })

  it('starts wherever the jump top is', () => {
    expect(planSceneEffect(scene('attacks', [hit('e1')]), hero('hunting-bow', 2), 500)!.startMs).toBe(500)
  })

  it('every effect is over before the fight card closes (1400 ms at normal speed)', () => {
    const plans = [
      planSceneEffect(scene('attacks', [hit('e1')]), hero('mortar', 10), JUMP)!,
      planSceneEffect(scene('casts Fireball', [hit('e1')]), hero(null), JUMP)!,
      planSceneEffect(scene('drains life', [hit('a1')], 'e1'), enemy('wraith'), JUMP)!,
      ...EFFECT_IDS.map((id) => ({ endMs: JUMP + EFFECTS[id].ms })),
    ]
    for (const plan of plans) expect(plan.endMs).toBeLessThanOrEqual(1400)
  })
})

describe('planSceneEffect: Vairess’s Fae talents', () => {
  const vairess = hero(null)
  const marked = (unitId: string, change: SceneResult['change']): SceneResult => ({ unitId, change, amount: 0 })

  it('lands the Fairydust cloud on every enemy she dusts', () => {
    const plan = planSceneEffect(scene('uses Fairydust', [marked('e1', 'dusted'), marked('e2', 'dusted')], 'v'), vairess, JUMP)!
    expect(plan).toMatchObject({ effect: 'fairydust', motion: 'land' })
    expect(plan.targets.map((target) => target.unitId)).toEqual(['e1', 'e2'])
  })

  it('plays the shield bubble, the blink pop and the shimmer on herself', () => {
    expect(planSceneEffect(scene('uses Sparkleshield', [marked('v', 'sparkle')], 'v'), vairess, JUMP)).toMatchObject({ effect: 'sparkleshield', motion: 'self' })
    expect(planSceneEffect(scene('uses Blink', [marked('v', 'blink')], 'v'), vairess, JUMP)).toMatchObject({ effect: 'blink', motion: 'self' })
    expect(planSceneEffect(scene('uses Fae trick', [marked('v', 'faeTrick')], 'v'), vairess, JUMP)).toMatchObject({ effect: 'faeTrick', motion: 'self' })
  })

  it('marks a dodge her Fae trick made, so the card sparkles on her', () => {
    const slipped: SceneResult = { unitId: 'v', change: 'dodge', amount: 0, slippedAway: true }
    const plan = planSceneEffect(scene('attacks', [slipped], 'e1'), enemy('bandit'), JUMP)!
    expect(plan.targets).toEqual([{ unitId: 'v', dodged: true, slippedAway: true }])
  })
})
