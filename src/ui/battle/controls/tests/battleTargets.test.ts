import { describe, expect, it } from 'vitest'
import { aimingInfo, forecastAt, hasAnyUse, isFriendlyMove, itemRangeTiles, keysOf, livingEnemy, rangeTiles, shownRange, targetIds, unitOnTile, walkShotTiles } from '../battleTargets'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'

const hero = testUnit({ tile: { x: 0, y: 0 } })
const nextTo = testEnemy({ tile: { x: 1, y: 0 } })
const farAway = testEnemy({ id: 'e2', tile: { x: 7, y: 5 } })
const battle = testBattle([hero, nextTo, farAway])

describe('targetIds', () => {
  it('is the enemies a normal attack reaches while the menu is up', () => {
    expect(targetIds(battle, { kind: 'acting', unit: 'a1' }, hero)).toEqual(new Set(['e1']))
  })

  it('is empty with no menu open', () => {
    expect(targetIds(battle, { kind: 'idle' }, hero)).toEqual(new Set())
    expect(targetIds(battle, { kind: 'acting', unit: 'a1' }, undefined)).toEqual(new Set())
  })

  it('is empty when the party is out of the supply the attack uses', () => {
    const archer = testUnit({ ammo: { kind: 'arrows', perAttack: 1 } })
    const noArrows = testBattle([archer, nextTo], { supplies: { gunpowder: 0, arrows: 0, reverence: 0, crystals: 0, food: 0, medicine: 0 } })
    expect(targetIds(noArrows, { kind: 'acting', unit: 'a1' }, archer)).toEqual(new Set())
    expect(hasAnyUse(noArrows, archer, 'attack')).toBe(false)
  })
})

describe('item lines', () => {
  it('lights up only the one the item would go on', () => {
    expect(targetIds(battle, { kind: 'acting', unit: 'a1', previewItem: { item: 'potion', target: 'a1' } }, hero)).toEqual(new Set(['a1']))
  })

  it('reaches the unit\'s own tile and the tiles right next to it (a potion\'s range is 1)', () => {
    expect(itemRangeTiles(battle, hero, 'potion')).toEqual(new Set(['0,0', '1,0', '0,1']))
  })
})

describe('hasAnyUse', () => {
  it('is true when someone is in reach, false when nobody is', () => {
    expect(hasAnyUse(battle, hero, 'attack')).toBe(true)
    expect(hasAnyUse(testBattle([hero, farAway]), hero, 'attack')).toBe(false)
  })
})

describe('forecastAt', () => {
  it('forecasts a hit on a target under the mouse', () => {
    const forecast = forecastAt(battle, { kind: 'acting', unit: 'a1' }, hero, new Set(['e1']), nextTo.tile)
    expect(forecast?.attacker).toBe(hero)
    expect(forecast?.target).toBe(nextTo)
  })

  it("gives none for an enemy that isn't a target, an empty tile, or no menu", () => {
    expect(forecastAt(battle, { kind: 'acting', unit: 'a1' }, hero, new Set(['e1']), farAway.tile)).toBeNull()
    expect(forecastAt(battle, { kind: 'acting', unit: 'a1' }, hero, new Set(['e1']), { x: 4, y: 4 })).toBeNull()
    expect(forecastAt(battle, { kind: 'idle' }, hero, new Set(['e1']), nextTo.tile)).toBeNull()
  })
})

describe('aimingInfo', () => {
  it('is empty when no aimed spell is picked', () => {
    const aiming = aimingInfo(battle, { kind: 'acting', unit: 'a1' }, hero)
    expect(aiming.aiming).toBeNull()
    expect(aiming.aimable.size).toBe(0)
    expect(aiming.aimHits.size).toBe(0)
  })

  it('lights up tiles to aim at, and what the spell hits from the hovered one', () => {
    const caster = testUnit({ spells: ['fireball'], mp: 50, maxMp: 50 })
    const aimingBattle = testBattle([caster, nextTo])
    const notHovering = aimingInfo(aimingBattle, { kind: 'targeting', unit: 'a1', move: 'fireball' }, caster)
    expect(notHovering.aiming).toBe('fireball')
    expect(notHovering.aimable.size).toBeGreaterThan(0)
    expect(notHovering.aimHits.size).toBe(0)
    const hover = { x: 1, y: 0 }
    const hovering = aimingInfo(aimingBattle, { kind: 'targeting', unit: 'a1', move: 'fireball', hover }, caster)
    expect(hovering.aimHits.has('1,0')).toBe(true)
  })
})

describe('livingEnemy', () => {
  it('finds a standing enemy, but not a fallen one or an adventurer', () => {
    const fallen = testEnemy({ id: 'e3', hp: 0 })
    const withFallen = testBattle([hero, nextTo, fallen])
    expect(livingEnemy(withFallen, 'e1')).toBe(nextTo)
    expect(livingEnemy(withFallen, 'e3')).toBeUndefined()
    expect(livingEnemy(withFallen, 'a1')).toBeUndefined()
    expect(livingEnemy(withFallen, null)).toBeUndefined()
  })

  it('also finds a standing cart or door (they can be clicked on to see what they are)', () => {
    const door = testUnit({ id: 'door-1', structure: 'door', tile: { x: 3, y: 2 } })
    expect(livingEnemy(testBattle([hero, door]), 'door-1')).toBe(door)
    expect(livingEnemy(testBattle([hero, { ...door, hp: 0 }]), 'door-1')).toBeUndefined()
  })
})

describe('unitOnTile', () => {
  it('finds whoever stands there', () => {
    expect(unitOnTile(battle, nextTo.tile)).toBe(nextTo)
  })

  it('finds a fallen ally lying there when nobody stands on the tile', () => {
    const lying = testUnit({ id: 'a2', hp: 0, tile: { x: 3, y: 3 } })
    expect(unitOnTile(testBattle([hero, lying]), { x: 3, y: 3 })).toBe(lying)
  })

  it('prefers someone standing over an ally lying on the same tile', () => {
    const lying = testUnit({ id: 'a2', hp: 0, tile: nextTo.tile })
    expect(unitOnTile(testBattle([lying, nextTo]), nextTo.tile)).toBe(nextTo)
  })
})

describe('keysOf', () => {
  it('turns tiles into a set of keys', () => {
    expect(keysOf([{ x: 1, y: 2 }, { x: 3, y: 4 }])).toEqual(new Set(['1,2', '3,4']))
  })
})

describe('rangeTiles', () => {
  it('is every tile a normal attack reaches, from the closest to the furthest', () => {
    const archer = testUnit({ tile: { x: 3, y: 3 }, attackRange: 2 })
    const tiles = rangeTiles(testBattle([archer]), archer, 'attack')
    expect(tiles.has('3,1')).toBe(true)
    expect(tiles.has('4,4')).toBe(true)
    expect(tiles.has('3,3')).toBe(false)
    expect(tiles.has('3,0')).toBe(false)
  })

  it('leaves out tiles too close for a mortar', () => {
    const gunner = testUnit({ tile: { x: 0, y: 0 }, attackRange: 10, minAttackRange: 5 })
    const tiles = rangeTiles(testBattle([gunner]), gunner, 'attack')
    expect(tiles.has('2,2')).toBe(false)
    expect(tiles.has('5,0')).toBe(true)
  })

  it('reaches as far as a spell does, the caster’s own tile included for one cast on allies', () => {
    const healer = testUnit({ tile: { x: 3, y: 3 }, spells: ['heal'] })
    const tiles = rangeTiles(testBattle([healer]), healer, 'heal')
    expect(tiles.has('3,3')).toBe(true)
    expect(tiles.has('5,3')).toBe(true)
    expect(tiles.has('6,3')).toBe(false)
  })

  it('is the tiles an aimed spell can be aimed at', () => {
    const mage = testUnit({ tile: { x: 0, y: 0 }, spells: ['fireball'], mp: 20, maxMp: 20 })
    expect(rangeTiles(testBattle([mage]), mage, 'fireball').size).toBeGreaterThan(0)
  })
})

describe('isFriendlyMove', () => {
  it('is true for a spell cast on your own side, and false for anything that hurts', () => {
    expect(isFriendlyMove('heal')).toBe(true)
    expect(isFriendlyMove('attack')).toBe(false)
    expect(isFriendlyMove('firebolt')).toBe(false)
  })
})

describe('targetIds while hovering a menu button', () => {
  it('highlights who the hovered move would reach: allies for Heal', () => {
    const healer = testUnit({ tile: { x: 0, y: 0 }, spells: ['heal'], divinity: 9, maxDivinity: 9 })
    const hurt = testUnit({ id: 'a2', tile: { x: 1, y: 0 }, hp: 5 })
    const enemy = testEnemy({ tile: { x: 0, y: 1 } })
    const targets = targetIds(testBattle([healer, hurt, enemy]), { kind: 'acting', unit: 'a1', preview: 'heal' }, healer)
    expect(targets.has('a2')).toBe(true)
    expect(targets.has('e1')).toBe(false)
  })
})

describe('walkShotTiles', () => {
  const archer = testUnit({ attackRange: 2 })
  const walkingTo = (tile: { x: number; y: number }) => ({ kind: 'moving' as const, unit: 'a1', path: [archer.tile, tile] })

  it('is where a ranged adventurer could shoot from the end of the gold arrow', () => {
    const tiles = walkShotTiles(testBattle([archer]), walkingTo({ x: 3, y: 3 }), archer)
    expect(tiles.has('5,3')).toBe(true)
    expect(tiles.has('3,2')).toBe(true)
    expect(tiles.has('6,3')).toBe(false)
    // Not from where the archer stands now.
    expect(tiles.has('0,1')).toBe(false)
  })

  it('is empty for a melee adventurer, and at any step but picking where to walk', () => {
    expect(walkShotTiles(battle, walkingTo({ x: 1, y: 1 }), hero)).toEqual(new Set())
    expect(walkShotTiles(battle, { kind: 'acting', unit: 'a1' }, archer)).toEqual(new Set())
    expect(walkShotTiles(battle, { kind: 'idle' }, undefined)).toEqual(new Set())
  })
})

describe('shownRange', () => {
  it('is the hovered move\'s range while acting, and not friendly for an attack', () => {
    const range = shownRange(battle, { kind: 'acting', unit: 'a1', preview: 'attack' }, hero)
    expect(range.tiles).toEqual(rangeTiles(battle, hero, 'attack'))
    expect(range.friendly).toBe(false)
  })

  it('is nothing while acting with no button hovered', () => {
    expect(shownRange(battle, { kind: 'acting', unit: 'a1' }, hero)).toEqual({ tiles: new Set(), friendly: false })
  })

  it('is the picked move\'s range while targeting, green for a heal', () => {
    const range = shownRange(battle, { kind: 'targeting', unit: 'a1', move: 'heal' }, hero)
    expect(range.tiles).toEqual(rangeTiles(battle, hero, 'heal'))
    expect(range.friendly).toBe(true)
  })

  it('is the item\'s range while the cursor is on an item line, green for a defensive potion', () => {
    const range = shownRange(battle, { kind: 'acting', unit: 'a1', previewItem: { item: 'potion', target: 'a1' } }, hero)
    expect(range.tiles).toEqual(itemRangeTiles(battle, hero, 'potion'))
    expect(range.friendly).toBe(true)
  })

  it('is nothing with nobody picked or no menu open', () => {
    expect(shownRange(battle, { kind: 'targeting', unit: 'a1', move: 'attack' }, undefined)).toEqual({ tiles: new Set(), friendly: false })
    expect(shownRange(battle, { kind: 'idle' }, hero)).toEqual({ tiles: new Set(), friendly: false })
  })
})

describe('the default captain’s pistol (the Shoot move)', () => {
  const captain = testUnit({ tile: { x: 0, y: 0 }, ability: { kind: 'pistolAndSword', pistolRange: 2, pistolAttack: 5 } })
  const twoAway = testEnemy({ id: 'e3', tile: { x: 2, y: 0 } })
  const deck = testBattle([captain, nextTo, twoAway, farAway])

  it('reaches enemies up to the pistol’s range, while his sword (Attack) only reaches next to him', () => {
    expect(targetIds(deck, { kind: 'targeting', unit: 'a1', move: 'pistol' }, captain)).toEqual(new Set(['e1', 'e3']))
    expect(targetIds(deck, { kind: 'targeting', unit: 'a1', move: 'attack' }, captain)).toEqual(new Set(['e1']))
    expect(rangeTiles(deck, captain, 'pistol').has('2,0')).toBe(true)
    expect(rangeTiles(deck, captain, 'pistol').has('3,0')).toBe(false)
  })

  it('forecasts the shot with the pistol’s attack', () => {
    const mode = { kind: 'targeting' as const, unit: 'a1', move: 'pistol' as const }
    const forecast = forecastAt(deck, mode, captain, targetIds(deck, mode, captain), { x: 2, y: 0 })
    expect(forecast?.target.id).toBe('e3')
    expect(isFriendlyMove('pistol')).toBe(false)
    expect(hasAnyUse(deck, captain, 'pistol')).toBe(true)
  })
})
