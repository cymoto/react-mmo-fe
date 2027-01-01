/**
 * Helpers for the scouting party tests only: a game with a few heroes, an arrows card on the
 * Expeditions board and supplies in the store, and short ways to send a party and let time pass.
 */
import { MILLISECONDS_PER_MINUTE } from '../../../../core/timeUnits'
import { applyAction } from '../../../../core/applyAction'
import { LOCAL_PLAYER } from '../../../../core/actions'
import { createNewGame, type GameState } from '../../../../core/gameState'
import type { Adventurer } from '../../../../heroes/adventurers'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'
import type { ResourceKind } from '../../../../map/resources'
import type { ExpeditionOffer } from '../../expeditionTypes'
import type { ScoutingParty } from '../scoutingTypes'

/** An arrows trip of 3 stops at medium risk (challenge rating 2): it needs 8 x 2 x 3 = 48 power. */
export const ARROWS_CARD: ExpeditionOffer = { resource: 'arrows', risk: 'medium', stops: 3, seed: 11 }
/** A copper trip of 4 stops at low risk (challenge rating 1): it needs 8 x 1 x 4 = 32 power. */
export const COPPER_CARD: ExpeditionOffer = { resource: 'copper', risk: 'low', stops: 4, seed: 23 }

/** Your own character: they never go scouting. */
export const you = makeTestAdventurer({ id: 'a9', name: 'Rook', level: 5 })
/** A level 3 hero with a hunting bow (attack 3): power 3 x 2 + 3 = 9. */
export const archer = makeTestAdventurer({ id: 'a1', name: 'Mira', level: 3, gear: { weapon: 'hunting-bow', armor: null } })
/** A level 2 hero with a short sword (attack 3) and a padded vest (armor 1): power 2 x 2 + 3 + 1 = 8. */
export const swordsman = makeTestAdventurer({ id: 'a2', name: 'Bram', level: 2, gear: { weapon: 'short-sword', armor: 'padded-vest' } })
/** A level 1 hero with nothing on, who knows Firebolt and Heal: power 2. */
export const caster = makeTestAdventurer({ id: 'a3', name: 'Ilse', level: 1, spells: ['firebolt', 'heal'] })

/** A game with you, these heroes, the arrows and copper cards on the board, and plenty of every supply in the store. */
export const scoutingGame = (heroes: Adventurer[] = [archer, swordsman, caster]): GameState => {
  const game = createNewGame(0, 3)
  const supplies = { gunpowder: 500, arrows: 500, reverence: 500, crystals: 500, food: 500, medicine: 500 }
  return {
    ...game,
    adventurers: [you, ...heroes],
    playerHeroId: you.id,
    expeditionBoard: { offers: [ARROWS_CARD, COPPER_CARD], rolled: 7 },
    map: { ...game.map, supplies },
  }
}

/** Sends a scouting party on this resource's card (arrows unless it says), through the rule book. */
export const sendParty = (state: GameState, party: string[], supplies: Partial<Record<ResourceKind, number>> = {}, resource: ResourceKind = 'arrows'): GameState => {
  return applyAction(state, { type: 'sendScoutingParty', resource, party, supplies, player: LOCAL_PLAYER })
}

/** A tick at this moment (milliseconds since the game began at 0). */
export const tickAt = (state: GameState, now: number): GameState => {
  return applyAction(state, { type: 'tick', now, player: LOCAL_PLAYER })
}

/** Minutes in milliseconds. */
export const minutes = (count: number): number => count * MILLISECONDS_PER_MINUTE

/**
 * The game with one more scouting party holding these heroes: still out, or (given `wornOutUntil`)
 * back from a failed trip and worn out until then. For the tests of the rules that check who's busy.
 */
export const withScoutingParty = (state: GameState, party: string[], wornOutUntil?: number): GameState => {
  const scouting: ScoutingParty = {
    id: `scout${(state.scoutingParties?.length ?? 0) + 1}`,
    ...{ resource: 'arrows', risk: 'low', stops: 3, haul: 120, party, supplies: {}, enough: {}, chance: 0.5, seed: 1, startedAt: 0, returnsAt: minutes(30) },
    ...(wornOutUntil === undefined ? {} : { wornOutUntil }),
  }
  return { ...state, scoutingParties: [...(state.scoutingParties ?? []), scouting] }
}
