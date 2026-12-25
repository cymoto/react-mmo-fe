import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER, type Action } from '../../../core/actions'
import { applyAction } from '../../../core/applyAction'
import type { GameState } from '../../../core/gameState'
import { noTroops } from '../../../config/troops'
import type { Battle } from '../../../battle/battleState'
import { letterForFight } from '../../../mail/fightLetters'
import { runFightCommand } from '../fightBattles'
import { CART_ID } from '../../../battle/garrison/fightSetups'
import { CART_LOAD_LOSS_PER_HIT } from '../../../config/fights'
import { gameWithAmbush, gameWithDefense, SMALL_ESCORT, testFight } from '../../tests/testFights'

const startFight = (fight = 'f1'): Action => ({ type: 'startFight', fight, player: LOCAL_PLAYER })

/** The game with fight f1's battle started. */
const started = (game: GameState) => applyAction(game, startFight())

/** Ends f1's battle as won. */
const win = (game: GameState) => runFightCommand(game, 'f1', (battle) => ({ ...battle, result: 'won' }))

/** Ends f1's battle as lost, with the troop units whose ids are given fallen. */
function lose(game: GameState, fallen: string[]): GameState {
  return runFightCommand(game, 'f1', (battle): Battle => ({
    ...battle,
    result: 'lost',
    units: battle.units.map((unit) => (fallen.includes(unit.id) ? { ...unit, hp: 0 } : unit)),
  }))
}

describe('starting a fight’s battle', () => {
  it('sets up a battle with the fight’s troops on the party side and moves the fight’s dice on', () => {
    const after = started(gameWithAmbush())
    const fight = after.fights[0]
    expect(fight.battle?.result).toBe('fighting')
    const troopIds = fight.battle!.units.filter((unit) => unit.side === 'party' && !unit.structure).map((unit) => unit.id).sort()
    expect(troopIds).toEqual(['troop-guard-1', 'troop-guard-2', 'troop-priest-1'])
  })

  it('a defense takes in every troop at home too, even ones hired after the attack', () => {
    const game = gameWithDefense()
    const hired = { ...game, map: { ...game.map, villages: [{ ...game.map.villages[0], troops: { ...noTroops(), rifleman: 1 } }, ...game.map.villages.slice(1)] } }
    const after = started(hired)
    expect(after.fights[0].troops).toEqual({ ...SMALL_ESCORT, rifleman: 1 })
    expect(after.map.villages[0].troops).toEqual(noTroops())
  })

  it('refuses a fight that isn’t there, one already started, or while another fight’s battle is on', () => {
    const game = gameWithAmbush()
    expect(applyAction(game, startFight('f9'))).toBe(game)
    const once = started(game)
    expect(applyAction(once, startFight())).toBe(once)
    const two = { ...once, fights: [...once.fights, testFight({ id: 'f2', kind: 'defense', convoy: null })] }
    expect(applyAction(two, startFight('f2'))).toBe(two)
  })
})

describe('battle commands in a fight', () => {
  it('a battle action with a fight id runs on that fight’s battle', () => {
    const game = started(gameWithAmbush())
    const after = applyAction(game, { type: 'endTurn', fight: 'f1', player: LOCAL_PLAYER })
    expect(after.fights[0].battle).not.toBe(game.fights[0].battle)
    // The quest's battles are left alone.
    expect(after.activeQuest).toBe(game.activeQuest)
  })

  it('does nothing for a fight that isn’t there or hasn’t started', () => {
    const game = gameWithAmbush()
    expect(applyAction(game, { type: 'endTurn', fight: 'f1', player: LOCAL_PLAYER })).toBe(game)
    expect(applyAction(game, { type: 'endTurn', fight: 'f9', player: LOCAL_PLAYER })).toBe(game)
  })
})

describe('the cart losing its load as it is hit (n: "everytime it\'s attacked it loses 5% of the supplies it holds")', () => {
  /** Wins f1's ambush with the cart hit this many times. */
  const winWithCartHits = (hits: number) =>
    runFightCommand(started(gameWithAmbush()), 'f1', (battle) => ({
      ...battle,
      result: 'won',
      units: battle.units.map((unit) => (unit.id === CART_ID ? { ...unit, hitsTaken: hits } : unit)),
    }))

  it('loses CART_LOAD_LOSS_PER_HIT of what is left of each resource every time it is hit, rounded down', () => {
    const after = winWithCartHits(2)
    expect(after.map.convoys[0].load.copper).toBe(Math.floor(100 * (1 - CART_LOAD_LOSS_PER_HIT) ** 2))
  })

  it('keeps all its load if it was never hit, and says how much was lost if it was', () => {
    expect(winWithCartHits(0).map.convoys[0].load.copper).toBe(100)
    expect(winWithCartHits(3).map.log.join(' ')).toContain('The cart was hit 3 times and lost some of its load.')
  })
})

describe('winning an ambush', () => {
  const after = win(started(gameWithAmbush()))

  it('the convoy moves on, later by the time it stood still, with every troop', () => {
    const convoy = after.map.convoys[0]
    expect(convoy.frozenAt).toBeNull()
    // It froze at 1000 and was freed at the map's time, 5000.
    expect(convoy.arrivesAt).toBe(gameWithAmbush().map.convoys[0].arrivesAt + 4000)
    expect(convoy.troops).toEqual(SMALL_ESCORT)
    expect(convoy.load.copper).toBe(100)
  })

  it('the fight and its letter are gone, with a line of news', () => {
    expect(after.fights).toEqual([])
    expect(letterForFight(after.mail, 'f1')).toBeUndefined()
    expect(after.map.log.at(-1)).toBe('Your troops beat off the ambush on the convoy from Ashford.')
  })

  it('even troops that fell come home alive', () => {
    const fallenButWon = runFightCommand(started(gameWithAmbush()), 'f1', (battle) => ({
      ...battle,
      result: 'won',
      units: battle.units.map((unit) => (unit.id === 'troop-guard-1' ? { ...unit, hp: 0 } : unit)),
    }))
    expect(fallenButWon.map.convoys[0].troops).toEqual(SMALL_ESCORT)
  })
})

describe('losing an ambush', () => {
  const after = lose(started(gameWithAmbush()), ['troop-guard-1', 'troop-priest-1'])

  it('the convoy and its load are lost, like a robbed convoy', () => {
    expect(after.map.convoys).toEqual([])
    expect(after.map.tally.convoysRobbed).toBe(1)
    expect(after.map.log.at(-1)).toBe('Raiders beat your troops and took the convoy from Ashford.')
  })

  it('troops that fell are gone for good, and the rest go home', () => {
    expect(after.map.villages[0].troops).toEqual({ ...noTroops(), guard: 1 })
  })

  it('the fight and its letter are gone', () => {
    expect(after.fights).toEqual([])
    expect(letterForFight(after.mail, 'f1')).toBeUndefined()
  })
})

describe('a village defense', () => {
  it('won: every troop goes back home, the village keeps its stores, and it counts as a raid beaten off', () => {
    const after = win(started(gameWithDefense()))
    expect(after.map.villages[0].troops).toEqual(SMALL_ESCORT)
    expect(after.map.villages[0].stored.copper).toBe(500)
    expect(after.map.tally.raidsBeaten).toBe(1)
    expect(after.fights).toEqual([])
    expect(after.map.log.at(-1)).toBe('Your troops drove the raiders out of Ashford.')
  })

  it('lost: the village loses its stores, and only the troops still standing go home', () => {
    const after = lose(started(gameWithDefense()), ['troop-guard-2'])
    expect(after.map.villages[0].stored.copper).toBe(0)
    expect(after.map.villages[0].troops).toEqual({ ...noTroops(), guard: 1, priest: 1 })
    expect(after.map.tally.raidsLost).toBe(1)
    expect(letterForFight(after.mail, 'f1')).toBeUndefined()
    expect(after.map.log.at(-1)).toBe('Raiders beat your troops and took everything Ashford had stored.')
  })
})

describe('the fight’s result, kept for the battle screen', () => {
  it('there is none before a fight ends', () => {
    expect(started(gameWithAmbush()).fightResult).toBeNull()
  })

  it('a won fight keeps what it was, where, that it was won, no troops lost, and the final board', () => {
    const after = win(started(gameWithAmbush()))
    expect(after.fightResult).toMatchObject({ fight: 'f1', kind: 'ambush', villageName: 'Ashford', result: 'won', troopsLost: noTroops() })
    expect(after.fightResult?.battle.result).toBe('won')
  })

  it('a lost fight counts the troops that fell for good', () => {
    const after = lose(started(gameWithDefense()), ['troop-guard-2'])
    expect(after.fightResult).toMatchObject({ kind: 'defense', result: 'lost', troopsLost: { ...noTroops(), guard: 1 } })
  })

  it('dismissFightResult clears it', () => {
    const after = applyAction(win(started(gameWithAmbush())), { type: 'dismissFightResult', player: LOCAL_PLAYER })
    expect(after.fightResult).toBeNull()
  })
})
