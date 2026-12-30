import { describe, expect, it } from 'vitest'
import { PLAYGROUND_RAID_WALL_CANNONS, SEA_ROWS } from '../../config/naval'
import { BEACH_COLUMN } from '../sea'
import { isWallCannon } from '../shipKinds'
import { createNavalBattle, defaultNavalSetup, withScenario, type NavalSetup } from '../playground'
import { runNavalCommand } from '../commands'
import { runBoardingCommand } from '../boarding/boardingBattle'
import type { Action } from '../../core/actions'
import { battleCommandOf } from '../../core/battleCommands'

const raidSetup: NavalSetup = withScenario(
  { player: [{ kind: 'transport', riflemen: 1, crew: 2 }], enemy: [{ kind: 'raider', riflemen: 3, crew: 4 }, { kind: 'skiff', riflemen: 1, crew: 1 }] },
  'raid',
)

/** The deck battle screen's End turn, as a command (like the naval playground's sendOnDeck). */
const endTurnOnDeck = battleCommandOf({ type: 'endTurn', boarding: 'playground', player: 'local' } as unknown as Action)!

describe('the playground’s naval raid', () => {
  const battle = createNavalBattle(raidSetup, 11)
  const walls = battle.ships.filter(isWallCannon)

  it('starts as an open-sea battle, and the scenario can be switched to a raid and back', () => {
    expect(defaultNavalSetup.scenario ?? 'sea').toBe('sea')
    expect(createNavalBattle(defaultNavalSetup, 11).sea.beach).toBeFalsy()
    expect(withScenario(raidSetup, 'sea').scenario).toBe('sea')
  })

  it('keeps the ships picked when the scenario changes', () => {
    expect(withScenario(raidSetup, 'sea').player).toEqual(raidSetup.player)
    expect(withScenario(raidSetup, 'sea').enemy).toEqual(raidSetup.enemy)
  })

  it('is the port raid’s sea: the beach wall down the far-left column', () => {
    expect(battle.sea.beach).toBe(true)
  })

  it('lines the beach wall with the most wall cannons the port can hold (n: max cannons), one a row', () => {
    expect(PLAYGROUND_RAID_WALL_CANNONS).toBe(SEA_ROWS)
    expect(walls).toHaveLength(Math.min(PLAYGROUND_RAID_WALL_CANNONS, battle.sea.rows))
    expect(walls.every((wall) => wall.tile.x === BEACH_COLUMN && wall.side === 'player')).toBe(true)
    expect(new Set(walls.map((wall) => wall.tile.y)).size).toBe(walls.length)
  })

  it('puts the ships you picked just right of the wall with stand-in captains, and the pirate ships you picked on the right', () => {
    const yours = battle.ships.filter((ship) => ship.side === 'player' && !isWallCannon(ship))
    const pirates = battle.ships.filter((ship) => ship.side === 'enemy')
    expect(yours).toHaveLength(1)
    expect(yours[0]).toMatchObject({ kind: 'transport', riflemen: 1, crew: 2, facing: 'right', tile: { x: BEACH_COLUMN + 1 } })
    expect(yours[0].captain).toMatchObject({ name: 'Captain' })
    expect(pirates.map((ship) => ship.kind)).toEqual(['raider', 'skiff'])
    expect(pirates[0]).toMatchObject({ riflemen: 3, crew: 4, facing: 'left' })
    expect(pirates.every((ship) => ship.captain === undefined)).toBe(true)
  })

  it('gives every unit on the sea its own id', () => {
    expect(new Set(battle.ships.map((ship) => ship.id)).size).toBe(battle.ships.length)
  })

  it('is the same raid for the same seed, and plays out to a win or a loss with only End turn pressed', () => {
    expect(createNavalBattle(raidSetup, 11)).toEqual(battle)
    let played = battle
    for (let turn = 0; turn < 400 && !played.result; turn++) {
      played = played.boarding ? runBoardingCommand(played, endTurnOnDeck) : runNavalCommand(played, { kind: 'endTurn' })
    }
    expect(played.result === 'won' || played.result === 'lost').toBe(true)
  })
})
