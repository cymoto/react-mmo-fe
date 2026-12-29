/**
 * "Renders without throwing" checks for the quick-time cards (aiming, strike, casting), fed the
 * odd moments a real battle can give them: the shooter, attacker, caster or target has left the
 * battle, a spell cast on a tile or on yourself, a target with lots of Agility.
 *
 * Why: in the sea battle a render error once took the whole page down (a black screen). These draw
 * each card once, to HTML text, with react-dom/server's renderToStaticMarkup (no browser needed): a
 * throw fails the test. (Timers and animation frames don't run when drawing to text, so each card
 * is drawn as it looks the moment it opens, at time 0.)
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { BattleControls } from '../../controls/useBattleControls'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'
import { AimCard } from '../aim/AimCard'
import { CastCard } from '../spell/CastCard'
import { StrikeCard } from '../strike/StrikeCard'

const hero = testUnit({ tile: { x: 1, y: 1 } })
const enemy = testEnemy({ tile: { x: 3, y: 1 }, agility: 12 })
const battle = testBattle([hero, enemy])
/** What the cards ask the controls: which gear a fighter holds (none here), and where to send the result. */
const controls = { gearOf: () => null, finishShot: () => {}, finishStrike: () => {}, finishCast: () => {} } as unknown as BattleControls

describe('the aiming card', () => {
  it('draws the shooter aiming at the target', () => {
    const html = renderToStaticMarkup(<AimCard battle={battle} shot={{ unit: 'a1', target: 'e1' }} controls={controls} />)
    expect(html).toContain(hero.name)
    expect(html).not.toContain('NaN')
  })

  it.each([
    ['the shooter', { unit: 'gone', target: 'e1' }],
    ['the target', { unit: 'a1', target: 'gone' }],
  ])('draws nothing when %s has left the battle', (_, shot) => {
    expect(renderToStaticMarkup(<AimCard battle={battle} shot={shot} controls={controls} />)).toBe('')
  })
})

describe('the strike card', () => {
  it('draws the attacker with the marker on the bar', () => {
    const html = renderToStaticMarkup(<StrikeCard battle={battle} pending={{ unit: 'a1', target: 'e1' }} controls={controls} />)
    expect(html).toContain(hero.name)
    expect(html).not.toContain('NaN')
  })

  it('draws a great hammer strike (a momentum marker) without throwing', () => {
    const hammerer = testUnit({ tile: { x: 1, y: 1 }, weapon: 'great-hammer' })
    const html = renderToStaticMarkup(<StrikeCard battle={testBattle([hammerer, enemy])} pending={{ unit: 'a1', target: 'e1' }} controls={controls} />)
    expect(html).not.toContain('NaN')
  })

  it.each([
    ['the attacker', { unit: 'gone', target: 'e1' }],
    ['the target', { unit: 'a1', target: 'gone' }],
  ])('draws nothing when %s has left the battle', (_, pending) => {
    expect(renderToStaticMarkup(<StrikeCard battle={battle} pending={pending} controls={controls} />)).toBe('')
  })
})

describe('the casting card', () => {
  it.each([
    ['at a target', { unit: 'a1', spell: 'fireball' as const, target: 'e1' }],
    ['at a tile', { unit: 'a1', spell: 'fireball' as const, at: { x: 3, y: 1 } }],
    ['on yourself', { unit: 'a1', spell: 'heal' as const, target: 'a1' }],
    ['at a target that has left the battle', { unit: 'a1', spell: 'fireball' as const, target: 'gone' }],
  ])('draws a spell cast %s without throwing', (_, cast) => {
    expect(renderToStaticMarkup(<CastCard battle={battle} cast={cast} controls={controls} />)).toContain(hero.name)
  })

  it('draws nothing when the caster has left the battle', () => {
    expect(renderToStaticMarkup(<CastCard battle={battle} cast={{ unit: 'gone', spell: 'fireball' }} controls={controls} />)).toBe('')
  })
})
