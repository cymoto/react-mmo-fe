import { describe, expect, it } from 'vitest'
import { runNavalCommand } from '../commands'
import { canGiveUpAtSea, giveUpAtSea, GAVE_UP_LINE } from '../giveUp'
import type { NavalBattle } from '../navalBattle'
import { makeTestBattle as makeDeckBattle } from '../../battle/tests/testBattle'
import { makeTestBattle, makeTestShip } from './testNaval'

const player = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 } })
const enemy = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 9, y: 5 } })

/** The battle with a fight on p1's deck going on (e1 boarded it). */
const withFightOnDeck = (battle: NavalBattle): NavalBattle => {
  return { ...battle, boarding: { boarderId: 'e1', targetId: 'p1', battle: makeDeckBattle([]), enemyShipsLeft: [] } }
}

describe('giving up a sea battle', () => {
  it('on your own turn, the battle is lost (your ships still afloat stay as they are) and the log says so', () => {
    const battle = makeTestBattle([player, enemy])
    expect(canGiveUpAtSea(battle)).toBe(true)
    expect(giveUpAtSea(battle)).toEqual({ ...battle, result: 'lost', log: [GAVE_UP_LINE] })
  })

  it('is the giveUp order', () => {
    const battle = makeTestBattle([player, enemy])
    expect(runNavalCommand(battle, { kind: 'giveUp' })).toEqual(giveUpAtSea(battle))
  })

  it('is refused while a fight on deck is on (give that one up on deck), or once the battle is over', () => {
    const onDeck = withFightOnDeck(makeTestBattle([player, enemy]))
    const won: NavalBattle = { ...makeTestBattle([player]), result: 'won' }
    const lost: NavalBattle = { ...makeTestBattle([enemy]), result: 'lost' }
    for (const battle of [onDeck, won, lost]) {
      expect(canGiveUpAtSea(battle)).toBe(false)
      expect(runNavalCommand(battle, { kind: 'giveUp' })).toBe(battle)
    }
  })
})
