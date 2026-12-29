import { describe, expect, it } from 'vitest'
import eventsFile from '../../data/events.json'
import piecesFile from '../../data/pieces.json'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'
import { runSteps } from '../../effects'
import { loadStory } from '../../loadStory'
import { makeTestContext } from '../../tests/testContext'

const party = [makeTestAdventurer({ id: 'a1', name: 'Mira' }), makeTestAdventurer({ id: 'a2', name: 'Bram' })]

describe('the real events’ consequences', () => {
  it('every choice of every event runs, and every line it writes reads as plain text', () => {
    const { library } = loadStory(eventsFile, piecesFile)
    for (const event of library.events) {
      for (const choice of event.choices) {
        // A few seeds, so both sides of chance checks get run.
        for (const seed of [1, 2, 3]) {
          const ctx = makeTestContext(party, seed)
          ctx.run.supplies = { gunpowder: 10, arrows: 10, reverence: 10, crystals: 10, food: 0, medicine: 0 }
          runSteps(choice.chosen ?? [], ctx)
          for (const line of ctx.lines) expect(line, `${event.id}: ${choice.label}`).not.toMatch(/undefined|NaN|\{|\}/)
        }
      }
    }
  })

  it('uses every kind of battle and reward consequence somewhere', () => {
    const used = new Set<string>()
    JSON.stringify(eventsFile, (key, value) => {
      used.add(key)
      return value
    })
    for (const name of ['buffNextBattle', 'enemyHp', 'enemyAttack', 'gainSupplies', 'loseSupplies', 'copper', 'spawn', 'remove', 'boss', 'fight']) {
      expect(used, name).toContain(name)
    }
  })
})
