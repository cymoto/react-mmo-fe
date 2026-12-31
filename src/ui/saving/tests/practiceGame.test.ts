import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LOCAL_PLAYER } from '../../../core/actions'
import { applyAction } from '../../../core/applyAction'
import { createNewGame, type GameState } from '../../../core/gameState'
import { giveMoney } from '../../admin/adminApi'
import { saveToBrowser } from '../browserSave'
import { claimGifts, uploadSave } from '../cloudApi'
import { isPracticing, practiceGame } from '../practiceGame'
import { syncOnline } from '../syncOnline'

/** A stand-in for the browser's localStorage (tests run outside a browser), that counts every write. */
const makeFakeStorage = () => {
  const items = new Map<string, string>()
  return {
    writes: 0,
    getItem: (key: string) => items.get(key) ?? null,
    setItem(key: string, value: string) {
      this.writes += 1
      items.set(key, value)
    },
    removeItem: (key: string) => items.delete(key),
  }
}

/** The real game: a new game an hour in, with a character made, so it's clearly not a fresh one. */
const realGame = (): GameState => {
  const start = createNewGame(1_000, 7)
  const made = applyAction(start, { type: 'tick', now: 3_600_000, player: LOCAL_PLAYER })
  return { ...made, copper: 4242n }
}

/** A few things a player does in the practice game: time passing, then the tab-hidden save and an online sync. */
const playPractice = async (state: GameState): Promise<GameState> => {
  const later = applyAction(state, { type: 'tick', now: 5_000_000, player: LOCAL_PLAYER })
  saveToBrowser(later)
  const ref = { current: later }
  await syncOnline(ref, () => {}, false)
  await syncOnline(ref, () => {}, true)
  return later
}

describe('the practice game', () => {
  let storage: ReturnType<typeof makeFakeStorage>
  let fetchCalls: ReturnType<typeof vi.fn>

  beforeEach(() => {
    storage = makeFakeStorage()
    vi.stubGlobal('localStorage', storage)
    // Any request the page makes would come through here; every answer is "ok, nothing waiting".
    fetchCalls = vi.fn(async () => new Response(JSON.stringify({ gifts: [] }), { status: 200 }))
    vi.stubGlobal('fetch', fetchCalls)
  })

  afterEach(() => {
    practiceGame.leave(0)
    vi.unstubAllGlobals()
  })

  it('is off until started, on while playing, and off again after leaving', () => {
    expect(isPracticing()).toBe(false)
    practiceGame.start(realGame(), 9_000)
    expect(isPracticing()).toBe(true)
    practiceGame.leave(9_500)
    expect(isPracticing()).toBe(false)
  })

  it('starts a brand new game, with no character, at the time it starts', () => {
    const fresh = practiceGame.start(realGame(), 9_000)
    expect(fresh.playerHeroId).toBeNull()
    expect(fresh.lastTickAt).toBe(9_000)
  })

  it('leaves the real save in the browser byte for byte as it was', async () => {
    saveToBrowser(realGame())
    const before = storage.getItem('idle-save')
    const writesBefore = storage.writes

    const fresh = practiceGame.start(realGame(), 9_000)
    await playPractice(fresh)
    practiceGame.leave(6_000_000)

    expect(storage.writes).toBe(writesBefore)
    expect(storage.getItem('idle-save')).toBe(before)
  })

  it('makes no request to the server at all while practicing', async () => {
    const fresh = practiceGame.start(realGame(), 9_000)
    await playPractice(fresh)
    expect(await uploadSave(fresh)).toBe(false)
    expect(await claimGifts([1, 2])).toBe(false)
    await expect(giveMoney('someone', 'gold', '5')).rejects.toThrow()
    expect(fetchCalls).not.toHaveBeenCalled()
  })

  it('hands back the real game on leaving, with the time away counted like any reopening', () => {
    const real = realGame()
    practiceGame.start(real, 9_000)
    const back = practiceGame.leave(7_000_000)
    expect(back).toEqual(applyAction(real, { type: 'resume', now: 7_000_000, player: LOCAL_PLAYER }))
  })

  it('gives back nothing when no practice game is going', () => {
    expect(practiceGame.leave(7_000_000)).toBeNull()
  })

  it('puts a message meant for the real game (like an online load) into the real game, not the practice one', () => {
    const real = realGame()
    const online = { ...real, copper: 99n }
    practiceGame.start(real, 9_000)
    practiceGame.sendToRealGame({ type: 'loadGame', state: online })
    const back = practiceGame.leave(7_000_000)
    expect(back).toEqual(applyAction(online, { type: 'resume', now: 7_000_000, player: LOCAL_PLAYER }))
  })

  it('saves to the browser and online as usual again once left', async () => {
    practiceGame.start(realGame(), 9_000)
    practiceGame.leave(9_500)
    saveToBrowser(realGame())
    expect(storage.writes).toBe(1)
    expect(await uploadSave(realGame())).toBe(true)
    expect(fetchCalls).toHaveBeenCalledTimes(1)
  })
})
