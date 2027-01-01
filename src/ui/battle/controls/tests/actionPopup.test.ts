import { describe, expect, it } from 'vitest'
import { mainItems, subItems, type Submenu } from '../actionPopup'
import { choiceAt, cursorAfterDirection, highlightedItem, highlightedMove, openedOn, startCursor, type MenuCursor } from '../menuCursor'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'

// A mage who knows a spell and a miracle, with an enemy right beside them.
const mage = testUnit({ spells: ['firebolt', 'heal'], mp: 20, maxMp: 20, divinity: 20, maxDivinity: 20 })
const nextDoor = testEnemy({ tile: { x: 1, y: 0 } })
const battle = testBattle([mage, nextDoor])

const ids = (items: { id: string }[]) => items.map((item) => item.id)
const enabled = (items: { id: string; enabled: boolean }[]) => items.filter((item) => item.enabled).map((item) => item.id)
const subFor = (submenu: Submenu) => subItems(battle, mage, submenu)

describe('mainItems', () => {
  it('lists Attack, Spell, Miracle, Item and Wait', () => {
    expect(ids(mainItems(battle, mage))).toEqual(['attack', 'spell', 'miracle', 'item', 'wait'])
    expect(mainItems(battle, mage)[0].label).toBe('Attack')
  })

  it('greys out Spell and Miracle when the unit knows none, Item when it carries none, and Attack when nobody is in reach', () => {
    const fighter = testUnit()
    const far = testEnemy({ tile: { x: 7, y: 5 } })
    expect(enabled(mainItems(testBattle([fighter, far]), fighter))).toEqual(['wait'])
  })

  it('reads Shoot for a weapon that fires from range (it goes through the aiming game)', () => {
    const archer = testUnit({ attackRange: 3, minAttackRange: 2 })
    expect(mainItems(testBattle([archer, nextDoor]), archer)[0].label).toBe('Shoot')
  })
})

describe('mainItems for the default captain (a pistol and a sword)', () => {
  const captain = testUnit({ ability: { kind: 'pistolAndSword', pistolRange: 2, pistolAttack: 5 } })
  const twoAway = testEnemy({ id: 'e2', tile: { x: 2, y: 0 } })

  it('has a Shoot line for the pistol and an Attack line for the sword', () => {
    const items = mainItems(testBattle([captain, nextDoor, twoAway]), captain)
    expect(ids(items)).toEqual(['pistol', 'attack', 'spell', 'miracle', 'item', 'wait'])
    expect(items.slice(0, 2).map((item) => item.label)).toEqual(['Shoot', 'Attack'])
  })

  it('greys out Attack with nobody next to him while Shoot still reaches, and each once he has used it', () => {
    expect(enabled(mainItems(testBattle([captain, twoAway]), captain))).toEqual(['pistol', 'wait'])
    const shot = { ...captain, splitTurn: { shot: true, slashed: false, stepsUsed: 0 } }
    expect(enabled(mainItems(testBattle([shot, nextDoor]), shot))).toEqual(['attack', 'wait'])
  })

  it('has no Shoot line for anyone without a pistol', () => {
    expect(ids(mainItems(battle, mage))).not.toContain('pistol')
  })
})

describe('subItems', () => {
  it('lists only the spells of that school, with their cost', () => {
    expect(ids(subFor('spell'))).toEqual(['firebolt'])
    expect(ids(subFor('miracle'))).toEqual(['heal'])
    expect(subFor('miracle')[0].label).toMatch(/Heal/)
  })

  it('greys out a spell nobody is in range for', () => {
    const lonely = testBattle([mage, testEnemy({ tile: { x: 7, y: 5 } })])
    expect(enabled(subItems(lonely, mage, 'spell'))).toEqual([])
  })
})

describe('moving the cursor', () => {
  const main = mainItems(battle, mage)
  const start = startCursor(main)

  it('starts on the first item that can be used', () => {
    expect(start).toEqual({ main: 0, open: null, sub: 0 })
    const fighter = testUnit()
    expect(startCursor(mainItems(testBattle([fighter]), fighter)).main).toBe(4)
  })

  it('goes down and up, wrapping round', () => {
    expect(cursorAfterDirection(start, main, subFor, 'down').main).toBe(1)
    expect(cursorAfterDirection(start, main, subFor, 'up').main).toBe(4)
  })

  it('skips greyed-out items', () => {
    const fighter = testUnit()
    const items = mainItems(testBattle([fighter, nextDoor]), fighter)
    const onAttack: MenuCursor = { main: 0, open: null, sub: 0 }
    expect(cursorAfterDirection(onAttack, items, () => [], 'down').main).toBe(4)
  })

  it('opens the submenu with right, and closes it with left', () => {
    const onSpell: MenuCursor = { main: 1, open: null, sub: 0 }
    const opened = cursorAfterDirection(onSpell, main, subFor, 'right')
    expect(opened.open).toBe('spell')
    expect(cursorAfterDirection(opened, main, subFor, 'left').open).toBeNull()
  })

  it('moves inside the open submenu', () => {
    const twoSpells = testUnit({ spells: ['firebolt', 'lightning-bolt'], mp: 20, maxMp: 20 })
    const twoBattle = testBattle([twoSpells, nextDoor])
    const items = mainItems(twoBattle, twoSpells)
    const open: MenuCursor = { main: 1, open: 'spell', sub: 0 }
    const sub = (submenu: Submenu) => subItems(twoBattle, twoSpells, submenu)
    expect(cursorAfterDirection(open, items, sub, 'down').sub).toBe(1)
    expect(cursorAfterDirection(open, items, sub, 'down').main).toBe(1)
  })
})

describe('choosing', () => {
  const main = mainItems(battle, mage)

  it('picks Attack, waits, or opens a submenu', () => {
    expect(choiceAt({ main: 0, open: null, sub: 0 }, main, subFor)).toEqual({ kind: 'move', move: 'attack' })
    expect(choiceAt({ main: 1, open: null, sub: 0 }, main, subFor)).toEqual({ kind: 'open', submenu: 'spell' })
    expect(choiceAt({ main: 4, open: null, sub: 0 }, main, subFor)).toEqual({ kind: 'wait' })
  })

  it('picks the spell in the open submenu', () => {
    expect(choiceAt({ main: 2, open: 'miracle', sub: 0 }, main, subFor)).toEqual({ kind: 'move', move: 'heal' })
  })

  it('does nothing on a greyed-out item', () => {
    const fighter = testUnit()
    const items = mainItems(testBattle([fighter]), fighter)
    expect(choiceAt({ main: 0, open: null, sub: 0 }, items, () => [])).toEqual({ kind: 'none' })
  })

  it('opens a submenu on its first usable spell', () => {
    expect(openedOn({ main: 1, open: null, sub: 0 }, 'spell', subFor)).toEqual({ main: 1, open: 'spell', sub: 0 })
  })

  it('says which move the cursor is on, for the range tint', () => {
    expect(highlightedMove({ main: 0, open: null, sub: 0 }, main, subFor)).toBe('attack')
    expect(highlightedMove({ main: 2, open: 'miracle', sub: 0 }, main, subFor)).toBe('heal')
    expect(highlightedMove({ main: 4, open: null, sub: 0 }, main, subFor)).toBeNull()
  })
})

describe('the Item submenu', () => {
  // A hero carrying 2 potions, hurt, with a hurt friend beside them and a full one further away.
  const carrier = testUnit({ id: 'a1', name: 'Mira', hp: 5, maxHp: 20, items: { potion: 2 } })
  const friend = testUnit({ id: 'a2', name: 'Bran', tile: { x: 1, y: 0 }, hp: 3, maxHp: 20 })
  const items = testBattle([carrier, friend, testEnemy({ tile: { x: 7, y: 5 } })])

  it('opens when the unit carries something, and lists the item on each person it can go on', () => {
    const main = mainItems(items, carrier)
    expect(main[3]).toMatchObject({ id: 'item', enabled: true, choice: { kind: 'open', submenu: 'item' } })
    const lines = subItems(items, carrier, 'item')
    expect(lines.map((line) => line.label)).toEqual(['Potion ×2 → yourself', 'Potion ×2 → Bran'])
    expect(choiceAt({ main: 3, open: 'item', sub: 1 }, main, (submenu) => subItems(items, carrier, submenu))).toEqual({ kind: 'item', item: 'potion', target: 'a2' })
  })

  it('says which item line the cursor is on (for its range tint), and nothing on a move line', () => {
    const main = mainItems(items, carrier)
    const subFor = (submenu: Submenu) => subItems(items, carrier, submenu)
    expect(highlightedItem({ main: 3, open: 'item', sub: 1 }, main, subFor)).toEqual({ item: 'potion', target: 'a2' })
    expect(highlightedItem({ main: 0, open: null, sub: 0 }, main, subFor)).toBeNull()
  })

  it('greys the item out when nobody hurt is in reach, and the Item line when the unit carries nothing', () => {
    const healthy = testUnit({ id: 'a1', items: { potion: 1 } })
    expect(subItems(testBattle([healthy]), healthy, 'item')).toMatchObject([{ label: 'Potion ×1', enabled: false, note: 'Nobody hurt in reach' }])
    expect(mainItems(testBattle([mage]), mage)[3]).toMatchObject({ enabled: false, note: 'Carries no items' })
  })

  it('greys out holy water when nobody in reach has Divinity to fill (no faith), with why', () => {
    const faithless = testUnit({ id: 'a1', items: { holyWater: 1 }, divinity: 0, maxDivinity: 0 })
    expect(subItems(testBattle([faithless]), faithless, 'item')).toMatchObject([{ label: 'Holy water ×1', enabled: false, note: 'Nobody low on Divinity in reach' }])
  })
})
