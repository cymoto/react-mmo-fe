import { describe, expect, it } from 'vitest'
import type { LoadoutItem } from '../../gear/loadout'
import { equipButtonLabel, whereItemIs } from '../loadoutText'

/** An item they can use, with one spare and nobody wearing it, unless a test says otherwise. */
function item(overrides: Partial<LoadoutItem> = {}): LoadoutItem {
  return { id: 'dagger', canUse: true, spare: 1, wornByThem: false, wornByOthers: [], wornIn: null, ...overrides } as LoadoutItem
}

describe('whereItemIs', () => {
  it('counts the spares', () => {
    expect(whereItemIs(item({ spare: 2 }))).toBe('2 spare')
  })

  it('says when they wear it, and in which slot for a secondary weapon', () => {
    expect(whereItemIs(item({ wornIn: 'weapon', spare: 0 }))).toBe('Wearing it · 0 spare')
    expect(whereItemIs(item({ wornIn: 'secondary', spare: 0 }))).toBe('Their secondary weapon · 0 spare')
  })

  it('names the others wearing a copy', () => {
    expect(whereItemIs(item({ wornByOthers: ['Bo', 'Mira'] }))).toBe('1 spare · worn by Bo, Mira')
  })
})

describe('equipButtonLabel', () => {
  it('says Equip when a spare is free and they can use it', () => {
    expect(equipButtonLabel(item())).toBe('Equip')
  })

  it('says why not otherwise, stats first', () => {
    expect(equipButtonLabel(item({ spare: 0 }))).toBe('None spare')
    expect(equipButtonLabel(item({ canUse: false, spare: 0 }))).toBe('Stats too low')
  })
})
