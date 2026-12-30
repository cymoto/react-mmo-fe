/**
 * "Renders without throwing" checks for the fight card (SceneCard in FightCard.tsx, with its
 * effect layer), fed the odd scenes a real battle can give it: the one acting or a target has
 * left the battle, a scene with nobody affected, a spell cast on yourself, a great hammer's smash,
 * an action with no effect of its own.
 *
 * Why: in the sea battle a render error once took the whole page down (a black screen). These draw
 * the card once, to HTML text, with react-dom/server's renderToStaticMarkup (no browser needed): a
 * throw fails the test. (Timers, animation frames and measuring don't run when drawing to text, so
 * the card is drawn as it looks the moment it opens.)
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { FightScene } from '../../../../battle/scenes/scenes'
import type { BattleControls } from '../../controls/useBattleControls'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'
import { SceneCard } from '../FightCard'
import { ParryPrompt } from '../../minigames/parry/ParryPrompt'

const hero = testUnit({ tile: { x: 1, y: 1 } })
const enemy = testEnemy({ tile: { x: 2, y: 1 } })
const battle = testBattle([hero, enemy])
/** The card only asks the controls which gear a fighter holds; none here. */
const controls = { gearOf: () => null } as unknown as BattleControls

const attack: FightScene = { id: 1, actorId: 'a1', action: 'attacks', terrain: 'plains', results: [{ unitId: 'e1', change: 'hit', amount: 5 }] }

const drawn = (scene: FightScene, inBattle = battle): string => {
  return renderToStaticMarkup(<SceneCard battle={inBattle} scene={scene} controls={controls} />)
}

describe('the fight card', () => {
  it.each([
    ['a plain attack', attack],
    ['a dodged shot', { ...attack, results: [{ unitId: 'e1', change: 'dodge' as const, amount: 0 }] }],
    ['a spell on several targets', { ...attack, action: 'casts Fireball', results: [{ unitId: 'e1', change: 'hit' as const, amount: 3 }, { unitId: 'a1', change: 'hit' as const, amount: 3 }] }],
    ['a Heal cast on yourself', { ...attack, action: 'casts Heal', results: [{ unitId: 'a1', change: 'heal' as const, amount: 8 }] }],
    ['an action with no effect of its own', { ...attack, action: 'does something new' }],
  ])('draws %s without throwing', (_, scene) => {
    expect(drawn(scene)).toContain(hero.name)
  })

  it('draws a great hammer smash without throwing', () => {
    const hammerer = testUnit({ tile: { x: 1, y: 1 }, weapon: 'great-hammer' })
    expect(drawn(attack, testBattle([hammerer, enemy]))).toContain(hammerer.name)
  })

  it('draws nothing when the one acting has left the battle', () => {
    expect(drawn({ ...attack, actorId: 'gone' })).toBe('')
  })

  it('draws nothing when everyone it affected has left the battle, or it affected nobody', () => {
    expect(drawn({ ...attack, results: [{ unitId: 'gone', change: 'hit', amount: 5 }] })).toBe('')
    expect(drawn({ ...attack, results: [] })).toBe('')
  })
})

describe('the parry arrows', () => {
  const noop = () => {}

  it.each([
    ['before any arrow shows', { pressed: [], showing: false }],
    ['with an arrow showing', { pressed: [], showing: true }],
    ['with more presses than arrows', { pressed: ['up', 'down', 'left'] as const, showing: true }],
  ])('draw %s without throwing', (_, beat) => {
    expect(() => renderToStaticMarkup(<ParryPrompt arrows={['up', 'down']} beat={{ ...beat, pressed: [...beat.pressed] }} windowMs={800} onPress={noop} />)).not.toThrow()
  })

  it('draw an empty row of arrows without throwing', () => {
    expect(() => renderToStaticMarkup(<ParryPrompt arrows={[]} beat={{ pressed: [], showing: true }} windowMs={800} onPress={noop} />)).not.toThrow()
  })
})

describe('the item over the head', () => {
  it('draws the item’s picture over the one using it, and none for an attack', () => {
    const potion: FightScene = { ...attack, action: 'uses a potion', results: [{ unitId: 'a1', change: 'heal', amount: 5 }] }
    expect(drawn(potion)).toContain('/art/items/potion.svg')
    expect(drawn(attack)).not.toContain('item-over-head')
  })
})
