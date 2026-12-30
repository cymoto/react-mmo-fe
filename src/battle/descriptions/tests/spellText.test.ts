import { describe, expect, it } from 'vitest'
import { BARRIER_BLOCK, BARRIER_TURNS, REVIVE_HP_SHARE } from '../../../config/miracles'
import { ICE_WALL_LENGTH, ICE_WALL_TURNS } from '../../../config/spells'
import { HASTE_MOVE, HASTE_TURNS } from '../../../config/miracles'
import { SPELL_IDS, SPELLS } from '../../magic/spells'
import { describeCost, describeFocus, describeReach } from '../spellText'

describe('describeCost', () => {
  it('says what casting costs, in MP for spells and Divinity for miracles', () => {
    expect(describeCost('firebolt')).toBe(`${SPELLS.firebolt.cost} MP`)
    expect(describeCost('heal')).toBe(`${SPELLS.heal.cost} Divinity`)
  })
})

describe('describeReach', () => {
  it('describes each kind of spell by what it hits or does', () => {
    expect(describeReach('firebolt')).toBe(`Hits one enemy up to ${SPELLS.firebolt.range} away`)
    expect(describeReach('fireball')).toBe(`Hits every enemy in a 3 x 3 area up to ${SPELLS.fireball.range} away`)
    expect(describeReach('lightning-bolt')).toBe(`Shoots ${SPELLS['lightning-bolt'].range} tiles in a straight line and hits the first one in the way`)
    expect(describeReach('ice-wall')).toBe(
      `Raises a wall of ice ${ICE_WALL_LENGTH} tiles long up to ${SPELLS['ice-wall'].range} away. It blocks walking and shots, and melts after ${ICE_WALL_TURNS} enemy turns`,
    )
    expect(describeReach('haste')).toBe(`Lets someone up to ${SPELLS.haste.range} away walk ${HASTE_MOVE} tiles farther for ${HASTE_TURNS} turns`)
    expect(describeReach('heal')).toBe(`Heals someone up to ${SPELLS.heal.range} away`)
    expect(describeReach('barrier')).toBe(
      `Shields someone up to ${SPELLS.barrier.range} away: they take ${BARRIER_BLOCK} less damage from each hit for ${BARRIER_TURNS} turns`,
    )
    expect(describeReach('revive')).toBe(`Brings back a fallen ally next to you with ${Math.round(REVIVE_HP_SHARE * 100)}% of their HP`)
  })

  it('has words for every spell and miracle', () => {
    for (const spell of SPELL_IDS) expect(describeReach(spell).length).toBeGreaterThan(0)
  })
})

describe('describeFocus', () => {
  it('says damage spells need a staff and heals need a holy mace for full strength', () => {
    expect(describeFocus('firebolt')).toBe('Full strength only with an Oak staff in hand (25% without)')
    expect(describeFocus('fireball')).toBe('Full strength only with an Oak staff in hand (25% without)')
    expect(describeFocus('heal')).toBe('Full strength only with a Holy mace in hand (25% without)')
  })

  it('says nothing for spells that hurt and heal nobody', () => {
    expect(describeFocus('haste')).toBe('')
    expect(describeFocus('barrier')).toBe('')
    expect(describeFocus('revive')).toBe('')
  })
})
