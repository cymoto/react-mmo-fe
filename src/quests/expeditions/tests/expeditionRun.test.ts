/**
 * Playing an expedition from start to end (n): starting it from the board, the site event and its
 * choices, scouting, a fight a choice starts, the haul event at the last stop, and coming home.
 * A small made-up library keeps each roll easy to follow.
 */
import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../../core/actions'
import type { GameState } from '../../../core/gameState'
import { playBattle } from '../../../battle/tests/testBattlePlayer'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { portShip } from '../../../port/tests/testPort'
import { addMoney } from '../../../economy/money'
import { addExperience } from '../../../heroes/levels'
import { EXPEDITION_KIND } from '../../kinds/questKinds'
import { makeTestEvent, makeTestLibrary } from '../../story/tests/testStory'
import type { StoryLibrary } from '../../story/types'
import { continueOn, mira, PLAIN_STATS, pickAt, rook, startWith, STRONG_STATS, youWith } from '../../tests/testQuest'
import { startExpedition } from '../expeditionStart'
import { expeditionHaulSoFar } from '../expeditionSites'
import type { ExpeditionOffer } from '../expeditionTypes'

/** A site with two to four wraiths: scout, go in, go in ready, sneak past. Each does just what it says (no rolls). */
const cave = makeTestEvent({
  id: 'cave',
  kind: 'discovery',
  site: [{ inside: 'ghosts' }],
  choices: [
    { label: 'Scout ahead', requires: { scouted: false }, chosen: [{ scout: true }] },
    { label: 'Go in', requires: { scouted: false }, chosen: [{ battle: 'site' }] },
    { label: 'Go in ready', requires: { scouted: true }, chosen: [{ battle: 'site', ready: true }] },
    { label: 'Sneak past', requires: { scouted: true }, chosen: [{ sneak: true }] },
  ],
})
/** The arrows trip's haul event: one choice raises the haul. */
const fletcherHut = makeTestEvent({ id: 'fletcher_hut', haulFor: 'arrows', choices: [{ label: 'Gather them all', chosen: [{ haul: 20 }] }] })
/** Only the cave at the stops before the last, and the hut at the last. */
const library: StoryLibrary = makeTestLibrary({ events: [cave, fletcherHut] })

/** An arrows trip of 3 stops at low risk. */
const ARROWS_TRIP: ExpeditionOffer = { resource: 'arrows', risk: 'low', stops: 3, seed: 7 }

/** A game with Mira hired, Rook as your own character, 10 arrows in the store, and the arrows trip on the board. */
const tripGame = (offer: ExpeditionOffer = ARROWS_TRIP): GameState => {
  const game = youWith([mira], library)
  return { ...game, expeditionBoard: { offers: [offer], rolled: 7 }, map: { ...game.map, supplies: { ...game.map.supplies, arrows: 10 } } }
}

/** Starts the arrows trip with these heroes (you and Mira unless it says: your own character goes only when picked). */
const startTrip = (state: GameState, party: string[] = [rook.id, mira.id]): GameState => {
  return startExpedition(state, { type: 'startExpedition', resource: 'arrows', party, player: LOCAL_PLAYER }, library)
}

/** The labels of the choices at the current stop. */
const labels = (state: GameState): string[] => {
  return state.activeQuest!.event.choices.map((choice) => choice.label)
}

/** Picks the choice with this label. */
const pick = (state: GameState, label: string): GameState => {
  return pickAt(state, labels(state).indexOf(label))
}

describe('startExpedition', () => {
  it('sends the picked heroes (you first, when picked) with all the supplies, takes the card and rolls a new one for its resource', () => {
    const started = startTrip(tripGame())
    const trip = started.activeQuest!
    expect(trip.party).toEqual([rook.id, mira.id])
    expect(trip.supplies.arrows).toBe(10)
    expect(started.map.supplies.arrows).toBe(0)
    expect(trip.stops).toBe(3)
    expect(trip.challengeRating).toBe(EXPEDITION_KIND.risks.low.challengeRating)
    expect(trip.expedition).toMatchObject({ resource: 'arrows', risk: 'low', baseHaul: EXPEDITION_KIND.resources.arrows.haulPerStop * 3, haulPercent: 0 })
    expect(started.expeditionBoard!.rolled).toBe(8)
    expect(started.expeditionBoard!.offers[0].seed).not.toBe(ARROWS_TRIP.seed)
  })

  it('leaves your own character home unless they’re picked', () => {
    expect(startTrip(tripGame(), [mira.id]).activeQuest!.party).toEqual([mira.id])
    expect(startTrip(tripGame(), [mira.id, rook.id]).activeQuest!.party).toEqual([rook.id, mira.id])
    expect(startTrip(tripGame(), [rook.id]).activeQuest!.party).toEqual([rook.id])
  })

  it('needs at least one hero: with nobody picked it doesn’t start', () => {
    const game = tripGame()
    expect(startTrip(game, [])).toBe(game)
  })

  it('shares the quest slot: it won’t start during a quest, and no quest starts during it', () => {
    // The usual quest needs a usual event: the default test library has one.
    const onQuest = startWith(tripGame(), [mira.id], makeTestLibrary())
    expect(startTrip(onQuest)).toBe(onQuest)
    const onTrip = startTrip(tripGame())
    expect(startWith(onTrip, [mira.id], makeTestLibrary())).toBe(onTrip)
  })

  it('won’t start with a party a quest couldn’t take: someone not hired, or a ship’s captain', () => {
    const game = tripGame()
    expect(startTrip(game, ['nobody'])).toBe(game)
    const withCaptain = { ...game, port: { ...game.port, ships: [portShip('s1', 'escort', 6, 4, mira.id)] } }
    expect(startTrip(withCaptain)).toBe(withCaptain)
  })

  it('won’t start a resource with no card', () => {
    const game = tripGame()
    const noCopper = startExpedition(game, { type: 'startExpedition', resource: 'copper', party: [mira.id], player: LOCAL_PLAYER }, library)
    expect(noCopper).toBe(game)
  })
})

describe('a site stop', () => {
  it('is set up with what’s inside rolled, and "Leave it" as its last choice', () => {
    const trip = startTrip(tripGame()).activeQuest!
    expect(trip.event.piece).toBe('cave')
    expect(trip.expedition!.site!.inside).toBe('ghosts')
    expect(labels(startTrip(tripGame()))).toEqual(['Scout ahead', 'Go in', EXPEDITION_KIND.leaveIt.label])
  })

  it('shows a wise party a hint of what’s inside, and roughly how many when wiser still', () => {
    const hint = EXPEDITION_KIND.insides.ghosts.hint
    const plain = makeTestAdventurer({ id: 'a1', name: 'Mira', stats: STRONG_STATS })
    const wise = makeTestAdventurer({ id: 'a1', name: 'Mira', stats: { ...STRONG_STATS, wisdom: EXPEDITION_KIND.wisdom.hint } })
    const wiser = makeTestAdventurer({ id: 'a1', name: 'Mira', stats: { ...STRONG_STATS, wisdom: EXPEDITION_KIND.wisdom.count } })
    const setupWith = (hero: typeof mira) => startTrip({ ...tripGame(), adventurers: [hero, rook] }).activeQuest!.event.setup
    expect(setupWith(plain)).not.toContain(hint)
    expect(setupWith(wise)).toBe(hint)
    expect(setupWith(wiser)).toMatch(new RegExp(`^${hint} By the signs, .+ of them\\.$`))
  })

  it('after scouting, "Continue" shows the same site again with "Go in ready" and "Sneak past"', () => {
    const scouted = pick(startTrip(tripGame()), 'Scout ahead')
    expect(scouted.activeQuest!.outcome![0]).toMatch(/^You scout ahead and see exactly what’s inside: Wraith ×\d\.$/)
    const again = continueOn(scouted, library)
    expect(again.activeQuest!.stopsDone).toBe(0)
    expect(labels(again)).toEqual(['Go in ready', 'Sneak past', EXPEDITION_KIND.leaveIt.label])
    expect(again.activeQuest!.event.setup).toBe(scouted.activeQuest!.outcome![0])
  })

  it('sneaking past adds half the site’s bonus and goes on with no fight', () => {
    const sneaked = pick(continueOn(pick(startTrip(tripGame()), 'Scout ahead'), library), 'Sneak past')
    expect(sneaked.activeQuest!.expedition!.haulPercent).toBe(Math.floor(EXPEDITION_KIND.insides.ghosts.bonusPercent / 2))
    const next = continueOn(sneaked, library)
    expect(next.activeQuest!.stopsDone).toBe(1)
    expect(next.activeQuest!.battle).toBeNull()
  })

  it('"Leave it" changes nothing and goes on', () => {
    const left = pick(startTrip(tripGame()), EXPEDITION_KIND.leaveIt.label)
    expect(left.activeQuest!.outcome).toEqual([EXPEDITION_KIND.leaveIt.text])
    expect(left.activeQuest!.expedition!.haulPercent).toBe(0)
    expect(continueOn(left, library).activeQuest!.stopsDone).toBe(1)
  })
})

describe('a fight on the way', () => {
  it('starts on "Continue" with the site’s enemies, at the same stop', () => {
    const goingIn = pick(startTrip(tripGame()), 'Go in')
    expect(goingIn.activeQuest!.outcome![0]).toMatch(/^A fight with the wraiths is coming/)
    const fighting = continueOn(goingIn, library)
    const enemies = fighting.activeQuest!.battle!.units.filter((unit) => unit.side === 'enemy')
    expect(enemies.length).toBe(goingIn.activeQuest!.expedition!.fight!.enemies.length)
    expect(enemies.every((unit) => unit.kind === 'wraith')).toBe(true)
    expect(fighting.activeQuest!.stopsDone).toBe(0)
  })

  it('going in ready takes the enemies’ first turn away', () => {
    const ready = continueOn(pick(continueOn(pick(startTrip(tripGame()), 'Scout ahead'), library), 'Go in ready'), library)
    expect(ready.activeQuest!.battle!.start).toEqual(['headstart'])
  })

  it('won: the haul grows by the site’s bonus, and "Continue" goes on to the next stop', () => {
    const won = playBattle(continueOn(pick(startTrip(tripGame()), 'Go in'), library))
    const trip = won.activeQuest!
    expect(trip.battle!.result).toBe('won')
    expect(trip.outcome).toContain('You beat the wraiths!')
    expect(trip.outcome).toContain(`The haul grows by ${EXPEDITION_KIND.insides.ghosts.bonusPercent}%.`)
    expect(trip.expedition!.haulPercent).toBe(EXPEDITION_KIND.insides.ghosts.bonusPercent)
    const next = continueOn(won, library)
    expect(next.activeQuest!.stopsDone).toBe(1)
    expect(next.activeQuest!.battle).toBeNull()
  })

  it('lost: the trip fails with no haul, and the unused supplies come home', () => {
    const weak = makeTestAdventurer({ id: 'a3', name: 'Rook', stats: PLAIN_STATS })
    const game = { ...tripGame(), adventurers: [weak], playerHeroId: weak.id }
    const lost = playBattle(continueOn(pick(startTrip(game, [weak.id]), 'Go in'), library))
    expect(lost.activeQuest!.battle!.result).toBe('lost')
    const home = continueOn(lost, library)
    expect(home.activeQuest).toBeNull()
    expect(home.questResult).toMatchObject({ cameHome: false, experience: 0, expeditionHaul: null })
    expect(home.map.supplies.arrows).toBe(lost.activeQuest!.supplies.arrows)
  })
})

describe('your own character', () => {
  it('must survive a fight when they went along', () => {
    const fight = continueOn(pick(startTrip(tripGame()), 'Go in'), library).activeQuest!.battle!
    expect(fight.units.find((unit) => unit.id === rook.id)?.mustSurvive).toBe(true)
  })

  it('isn’t in a fight when they stayed home, so nobody must survive it', () => {
    const fight = continueOn(pick(startTrip(tripGame(), [mira.id]), 'Go in'), library).activeQuest!.battle!
    expect(fight.units.some((unit) => unit.id === rook.id)).toBe(false)
    expect(fight.units.some((unit) => unit.mustSurvive)).toBe(false)
  })

  it('with them home, the fight is lost only when every hero sent falls', () => {
    const weak = makeTestAdventurer({ id: 'a2', name: 'Pip', stats: PLAIN_STATS })
    const game = { ...tripGame(), adventurers: [...tripGame().adventurers, weak] }
    const lost = playBattle(continueOn(pick(startTrip(game, [weak.id]), 'Go in'), library))
    expect(lost.activeQuest!.battle!.result).toBe('lost')
    const home = continueOn(lost, library)
    expect(home.questResult).toMatchObject({ cameHome: false, fallenHero: null, expeditionHaul: null })
  })

  it('falling fails the trip at once: no haul, and the result names them', () => {
    const left = pick(startTrip(tripGame()), EXPEDITION_KIND.leaveIt.label)
    const fallen = { ...left, activeQuest: { ...left.activeQuest!, hp: { ...left.activeQuest!.hp, [rook.id]: 0 } } }
    const home = continueOn(fallen, library)
    expect(home.activeQuest).toBeNull()
    expect(home.questResult).toMatchObject({ cameHome: false, fallenHero: 'Rook', expeditionHaul: null })
  })
})

describe('the last stop and coming home', () => {
  /** Leaves every site and plays to the haul event. */
  const atTheHaul = (state: GameState): GameState => {
    let current = state
    while (current.activeQuest!.event.piece !== 'fletcher_hut') current = continueOn(pick(current, EXPEDITION_KIND.leaveIt.label), library)
    return current
  }

  it('is the haul event for the trip’s resource', () => {
    const last = atTheHaul(startTrip(tripGame()))
    expect(last.activeQuest!.stopsDone).toBe(2)
    expect(labels(last)).toEqual(['Gather them all'])
  })

  it('brings the haul (with every bonus) to the kingdom’s store, and experience for each stop', () => {
    const gathered = pick(atTheHaul(startTrip(tripGame())), 'Gather them all')
    const haul = expeditionHaulSoFar(gathered.activeQuest!.expedition!)
    expect(haul).toBe(Math.round(EXPEDITION_KIND.resources.arrows.haulPerStop * 3 * 1.2))
    const home = continueOn(gathered, library)
    expect(home.activeQuest).toBeNull()
    expect(home.map.supplies.arrows).toBe(10 + haul)
    const experience = 3 * EXPEDITION_KIND.experiencePerStop
    expect(home.questResult).toMatchObject({ name: EXPEDITION_KIND.resources.arrows.title, cameHome: true, experience, copper: 0, loot: null, unlockedTown: null, expeditionHaul: { resource: 'arrows', amount: haul } })
    expect(home.adventurers.find((a) => a.id === mira.id)).toEqual(addExperience(mira, experience))
  })

  it('a copper trip’s haul is money', () => {
    const copperLibrary = makeTestLibrary({ events: [cave, makeTestEvent({ id: 'copper_seam', haulFor: 'copper' })] })
    const game = { ...tripGame(), expeditionBoard: { offers: [{ ...ARROWS_TRIP, resource: 'copper' as const }], rolled: 7 } }
    let current = startExpedition(game, { type: 'startExpedition', resource: 'copper', party: [rook.id], player: LOCAL_PLAYER }, copperLibrary)
    while (current.activeQuest) current = leaveAndContinue(current, copperLibrary)
    const haul = EXPEDITION_KIND.resources.copper.haulPerStop * 3
    expect(current.questResult).toMatchObject({ cameHome: true, copper: haul, expeditionHaul: { resource: 'copper', amount: haul } })
    expect(current.copper).toBe(addMoney(game.copper, haul))
  })
})

/** Picks "Leave it" (or the only choice) and presses "Continue". */
const leaveAndContinue = (state: GameState, lib: StoryLibrary): GameState => {
  const choices = labels(state)
  const index = Math.max(0, choices.indexOf(EXPEDITION_KIND.leaveIt.label))
  return continueOn(pickAt(state, index), lib)
}
