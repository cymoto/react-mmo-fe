import { describe, expect, it } from 'vitest'
import { DIVINITY_PER_FAITH, HP_PER_STRENGTH, HP_PER_TOUGHNESS, MP_PER_INTELLIGENCE, MP_PER_WISDOM } from '../../config/adventurers'
import { AGILITY_PER_EXTRA_MOVE, BASE_DAMAGE, BASE_MOVE, DODGE_PER_AGILITY, MAX_DODGE, SPREAD_CUT_PER_WISDOM } from '../../config/combat'
import { CALM_MAX, CALM_PER_STRENGTH, CALM_PER_TOUGHNESS } from '../../config/strikeGame'
import { SMOOTH_MAX, SMOOTH_PER_WISDOM, FOCUS_MAX, FOCUS_PER_WISDOM, STEADY_MAX, STEADY_PER_POINT } from '../../config/aimingGame'
import { STAT_NAMES } from '../../heroes/stats'
import { attributeEntries, attributeEntry } from '../attributeEntries'

const percent = (share: number) => `${Math.round(share * 100)}%`
const text = (stat: Parameters<typeof attributeEntry>[0]) => attributeEntry(stat).facts.join(' | ')

describe('attribute entries', () => {
  it('lists every stat once, in the order screens list them', () => {
    expect(attributeEntries().map((entry) => entry.id)).toEqual(STAT_NAMES.map((stat) => `stat-${stat}`))
  })

  it('names the stat with its short name', () => {
    expect(attributeEntry('strength').name).toBe('Strength (STR)')
  })

  it('Strength: hit power, HP and a calmer strike slider', () => {
    const strength = text('strength')
    expect(strength).toContain(`damage is ${BASE_DAMAGE} + attack − the target’s defense`)
    expect(strength).toContain(`+${HP_PER_STRENGTH} most HP per point`)
    expect(strength).toContain(`${percent(CALM_PER_STRENGTH)} calmer per point`)
    expect(strength).toContain(`${percent(CALM_MAX)} at most`)
  })

  it('Agility: dodge, move, casting, armor cost, a harder target to aim at, and the weapons that hit with it', () => {
    const agility = text('agility')
    expect(agility).toContain(`dodges ${percent(DODGE_PER_AGILITY)} of physical hits for each point over the attacker (${percent(MAX_DODGE)} at most`)
    expect(agility).toContain(`Moves ${BASE_MOVE} tiles a turn, +1 for every ${AGILITY_PER_EXTRA_MOVE} Agility`)
    expect(agility).toContain('Dagger')
    expect(agility).toMatch(/Light armor −1/)
    expect(agility).not.toContain('steadier')
    expect(agility).toContain('aiming card: the more Agility an enemy has, the further, faster and jerkier it moves')
    expect(agility).toMatch(/To cast: .*Firebolt 3/)
  })

  it('Toughness: cuts physical damage, more HP, a calmer slider, and armor needs it', () => {
    const toughness = text('toughness')
    expect(toughness).toContain('Cuts physical damage taken by 1 per point')
    expect(toughness).toContain(`+${HP_PER_TOUGHNESS} most HP per point`)
    expect(toughness).toContain(`${percent(CALM_PER_TOUGHNESS)} calmer per point`)
    expect(toughness).toMatch(/Needed to wear: .*Plate armor/)
  })

  it('Wisdom: magic resistance, MP, MP back each turn, steadier rolls and aim with guns, knives and mortars', () => {
    const wisdom = text('wisdom')
    expect(wisdom).toContain('Cuts magic damage taken by 1 per point')
    expect(wisdom).toContain(`+${MP_PER_WISDOM} most MP per point`)
    expect(wisdom).toContain('MP back at the start of each turn: half your Wisdom')
    expect(wisdom).toContain(`${percent(SPREAD_CUT_PER_WISDOM)} less per point`)
    expect(wisdom).toMatch(/Aiming \(.*Musket.*\)/)
    expect(wisdom).not.toMatch(/Aiming \(.*Hunting bow.*\)/)
    expect(text('agility')).toMatch(/Aiming \(.*Hunting bow.*Hand crossbow.*\)|Aiming \(.*Hand crossbow.*Hunting bow.*\)/)
    expect(text('agility')).not.toMatch(/Aiming \(.*Musket.*\)/)
    expect(wisdom).toContain(`drifts ${percent(STEADY_PER_POINT)} less far (${percent(STEADY_MAX)} at most)`)
    expect(wisdom).toContain(`${percent(SMOOTH_PER_WISDOM)} less random (${percent(SMOOTH_MAX)} at most)`)
    expect(wisdom).toContain(`${percent(FOCUS_PER_WISDOM)} of the way onto the target (${percent(FOCUS_MAX)} at most)`)
  })

  it('Intelligence: spell power, MP and learning spells', () => {
    const intelligence = text('intelligence')
    expect(intelligence).toContain(`+${MP_PER_INTELLIGENCE} most MP per point`)
    expect(intelligence).toMatch(/To learn: .*Firebolt 3/)
    expect(intelligence).toContain('Spell power')
    expect(intelligence).toContain('full strength only with an Oak staff in hand (25% without)')
  })

  it('Faith: miracle power, Divinity and learning miracles', () => {
    const faith = text('faith')
    expect(faith).toContain(`+${DIVINITY_PER_FAITH} most Divinity per point`)
    expect(faith).toMatch(/To learn: .*Heal/)
    expect(faith).toContain('Miracle power')
    expect(faith).toContain('full strength only with a Holy mace in hand (25% without)')
  })

  it('says how many quest choices check the stat', () => {
    expect(text('faith')).toMatch(/Quest choices that need it: \d+ \(Faith \d+( to \d+)?\)/)
  })
})
