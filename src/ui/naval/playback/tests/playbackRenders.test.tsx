/**
 * "Renders without throwing" checks for the naval playback pieces (EventPlayback.tsx and
 * the parts it shows), fed the odd events a real battle can produce: a course of one tile
 * or none, a ship that's gone, a broadside with no cannons, a rifle card with nobody on deck.
 *
 * Why: a ship's glide once looked up a tile its course didn't have, the render threw, and
 * React took the whole page down (a black screen). These draw each piece once, to HTML text,
 * with react-dom/server's renderToStaticMarkup (no browser needed): a throw fails the test.
 * (Hooks that run timers or animation frames don't run when drawing to text, so the
 * pieces are drawn as they look the moment they open.)
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { BoardingEvent, BroadsideEvent, NavalEvent, RifleEvent, SailEvent } from '../../../../naval/events'
import { makeTestBattle, makeTestShip } from '../../../../naval/tests/testNaval'
import { EventPlayback } from '../EventPlayback'

const ship = makeTestShip({ id: 'p1', tile: { x: 4, y: 2 } })
const battle = makeTestBattle([ship])
const noop = () => {}

/** The event drawn once as HTML, the way the sea board shows it over the board. */
const drawn = (event: NavalEvent): string => {
  return renderToStaticMarkup(<EventPlayback event={event} battle={battle} onDone={noop} />)
}

const sail = (path: SailEvent['path'], shipId = 'p1'): SailEvent => ({ kind: 'sail', shipId, path, startFacing: 'right' })

describe('a sail played back', () => {
  it('draws the ship on its first tile as it sets off', () => {
    expect(drawn(sail([{ x: 1, y: 1 }, { x: 2, y: 1 }]))).toContain('p1')
  })

  it('draws a course of one tile without throwing', () => {
    expect(() => drawn(sail([{ x: 4, y: 2 }]))).not.toThrow()
  })

  it('draws a course with no tiles at the ship\'s own tile, never at "NaN%"', () => {
    const html = drawn(sail([]))
    expect(html).not.toContain('NaN')
    expect(html).toContain('left:25%')
  })

  it('draws nothing for a ship that is no longer in the battle (sunk or taken)', () => {
    expect(drawn(sail([{ x: 1, y: 1 }, { x: 2, y: 1 }], 'gone'))).toBe('')
  })
})

describe('a broadside played back', () => {
  const broadside: BroadsideEvent = { kind: 'broadside', shipId: 'p1', targetId: 'e1', side: 'port', from: { x: 4, y: 2 }, to: { x: 4, y: 5 }, cannons: 3, hits: 1, damage: 4, sunk: false }

  it.each([
    ['three cannons, one hit', broadside],
    ['no cannons at all', { ...broadside, cannons: 0, hits: 0, damage: 0 }],
    ['every ball a hit that sinks it', { ...broadside, hits: 3, sunk: true }],
    ['more hits than cannons', { ...broadside, cannons: 1, hits: 5 }],
  ])('draws %s without throwing', (_, event) => {
    expect(() => drawn(event)).not.toThrow()
  })

  it('draws a burst for each ball that hit and a splash for each miss, in the order they were fired', () => {
    const html = drawn({ ...broadside, cannons: 3, hits: 1, balls: [false, true, false] })
    expect(html.match(/naval-burst/g)).toHaveLength(1)
    expect(html.indexOf('naval-impact-hit')).toBeGreaterThan(html.indexOf('naval-impact'))
  })
})

describe('a rifle card played back', () => {
  const volley = { shots: 2, hits: 1, riflemenKilled: 1, crewKilled: 0 }
  const rifles: RifleEvent = { kind: 'rifles', shipId: 'p1', targetId: 'e1', shooterName: 'Gull', targetName: 'Shark', shooterSide: 'player', shooterRiflemen: 2, targetRiflemen: 2, volley, reply: null }

  it.each([
    ['nobody firing back', rifles],
    ['the survivors firing back', { ...rifles, reply: volley }],
    ['no riflemen on either deck', { ...rifles, shooterRiflemen: 0, targetRiflemen: 0, volley: { shots: 0, hits: 0, riflemenKilled: 0, crewKilled: 0 } }],
    ['more killed than were on deck', { ...rifles, targetRiflemen: 1, volley: { ...volley, riflemenKilled: 3 } }],
  ])('draws %s without throwing', (_, event) => {
    expect(() => drawn(event)).not.toThrow()
  })
})

describe('a boarding played back', () => {
  const boarding = (outcome: BoardingEvent['outcome']): BoardingEvent => ({ kind: 'boarding', shipId: 'p1', targetId: 'e1', from: { x: 4, y: 2 }, to: { x: 5, y: 2 }, outcome })

  it.each(['starts', 'taken', 'repelled'] as const)('draws the banner when the boarding %s', (outcome) => {
    expect(drawn(boarding(outcome))).toContain('Boarding!')
  })
})
