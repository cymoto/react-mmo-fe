/**
 * The naval playground end to end, the way its screen plays it (ui/naval/playground/NavalPlayground.tsx):
 * the default setup makes a battle, orders at sea go through runNavalCommand, and the fight on deck's
 * commands (the battle screen's actions, turned into commands by battleCommandOf) go through runBoardingCommand.
 */
import { describe, expect, it } from 'vitest'
import type { Action } from '../../core/actions'
import { battleCommandOf } from '../../core/battleCommands'
import { runBoardingCommand } from '../boardingBattle'
import { runNavalCommand } from '../commands'
import { findShip, shipsOf, withShip, type NavalBattle } from '../navalBattle'
import { createNavalBattle, defaultNavalSetup } from '../setup'

/** What the deck's battle screen sends, run on the playground's battle like sendOnDeck does. */
function onDeck(battle: NavalBattle, action: Record<string, unknown>): NavalBattle {
  const command = battleCommandOf({ boarding: 'playground', player: 'local', ...action } as unknown as Action)
  return command ? runBoardingCommand(battle, command) : battle
}

/** The default playground battle with the player's first ship moved right beside the first enemy ship. */
function besideAnEnemy(): NavalBattle {
  const battle = createNavalBattle(defaultNavalSetup, 7)
  const enemy = shipsOf(battle, 'enemy')[0]
  return withShip(battle, { ...findShip(battle, 'p1')!, tile: { x: enemy.tile.x - 1, y: enemy.tile.y } })
}

describe('the naval playground', () => {
  it('boards with its stand-in captain, and a rifleman’s potion works on deck', () => {
    const boarded = runNavalCommand(besideAnEnemy(), { kind: 'board', shipId: 'p1', targetId: shipsOf(besideAnEnemy(), 'enemy')[0].id })
    const deck = boarded.boarding!.battle
    expect(deck.units.find((unit) => unit.id === 'captain-p1')).toMatchObject({ captain: true, side: 'party' })
    // Riflemen 1 and 3 stand side by side at the back of the deck; hurt rifleman 3.
    const units = deck.units.map((unit) => (unit.id === 'troop-rifleman-3' ? { ...unit, hp: 1 } : unit))
    const hurt = { ...boarded, boarding: { ...boarded.boarding!, battle: { ...deck, units } } }
    const healed = onDeck(hurt, { type: 'usePotion', unit: 'troop-rifleman-1', target: 'troop-rifleman-3' })
    expect(healed.boarding!.battle.units.find((unit) => unit.id === 'troop-rifleman-3')!.hp).toBeGreaterThan(1)
  })

  it('plays out to a win or a loss with only End turn pressed, at sea and on deck', () => {
    let battle = createNavalBattle(defaultNavalSetup, 3)
    for (let turn = 0; turn < 400 && !battle.result; turn++) {
      battle = battle.boarding ? onDeck(battle, { type: 'endTurn' }) : runNavalCommand(battle, { kind: 'endTurn' })
    }
    expect(battle.result === 'won' || battle.result === 'lost').toBe(true)
  })
})
