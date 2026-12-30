/**
 * The naval playground end to end, the way its screen plays it (ui/info/playground/naval/NavalPlayground.tsx):
 * the default setup makes a battle, orders at sea go through runNavalCommand, and the fight on deck's
 * commands (the battle screen's actions, turned into commands by battleCommandOf) go through runBoardingCommand.
 */
import { describe, expect, it } from 'vitest'
import type { Action } from '../../core/actions'
import { battleCommandOf } from '../../core/battleCommands'
import { runBoardingCommand } from '../boarding/boardingBattle'
import { runNavalCommand } from '../commands'
import { findShip, shipsOf, withShip, type NavalBattle } from '../navalBattle'
import { createNavalBattle, defaultNavalSetup } from '../playground'
import { countOf } from '../../items/items'

/** What the deck's battle screen sends, run on the playground's battle like sendOnDeck does. */
const onDeck = (battle: NavalBattle, action: Record<string, unknown>): NavalBattle => {
  const command = battleCommandOf({ boarding: 'playground', player: 'local', ...action } as unknown as Action)
  return command ? runBoardingCommand(battle, command) : battle
}

/** The default playground battle with the player's first ship moved right beside the first enemy ship. */
const besideAnEnemy = (): NavalBattle => {
  const battle = createNavalBattle(defaultNavalSetup, 7)
  const enemy = shipsOf(battle, 'enemy')[0]
  return withShip(battle, { ...findShip(battle, 'p1')!, tile: { x: enemy.tile.x - 1, y: enemy.tile.y } })
}

describe('the naval playground', () => {
  it('boards with its stand-in captain; your side carries no potions there (n), but a pirate rifleman’s potion still works', () => {
    const boarded = runNavalCommand(besideAnEnemy(), { kind: 'board', shipId: 'p1', targetId: shipsOf(besideAnEnemy(), 'enemy')[0].id })
    const deck = boarded.boarding!.battle
    expect(deck.units.find((unit) => unit.id === 'captain-p1')).toMatchObject({ captain: true, side: 'party' })
    expect(deck.units.filter((unit) => unit.side === 'party').every((unit) => countOf(unit.items, 'potion') === 0)).toBe(true)
    expect(deck.units.filter((unit) => unit.kind === 'pirate_rifleman').every((unit) => countOf(unit.items, 'potion') > 0)).toBe(true)
    const refused = onDeck(boarded, { type: 'useItem', unit: 'captain-p1', item: 'potion', target: 'captain-p1' })
    expect(refused).toBe(boarded)
  })

  it('plays out to a win or a loss with only End turn pressed, at sea and on deck', () => {
    let battle = createNavalBattle(defaultNavalSetup, 3)
    for (let turn = 0; turn < 400 && !battle.result; turn++) {
      battle = battle.boarding ? onDeck(battle, { type: 'endTurn' }) : runNavalCommand(battle, { kind: 'endTurn' })
    }
    expect(battle.result === 'won' || battle.result === 'lost').toBe(true)
  })
})
