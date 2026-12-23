import { describe, expect, it } from 'vitest'
import { DEFAULT_FAMILIES, fitsBosses, fitsFamily, isForVillain, villainOf } from '../forVillain'
import { makeTestEvent, makeTestLibrary } from './testStory'

// Three made-up villains to test with: an undead one (who uses skeleton events by default),
// a dragon who can use three families, and a machine maker who uses automaton events instead of skeletons.
const abbot = { name: 'the Bone Abbot', tags: ['undead', 'holy'], families: ['skeletons'] }
const naeruhn = { name: 'Naeruhn', tags: ['dragon'], families: ['skeletons', 'golems', 'drakes'] }
const warmachine = { name: 'Dr Warmachine', tags: ['machines'], families: ['automatons'] }

describe('fitsBosses', () => {
  it('fits every villain when the event names no bosses, or says "any"', () => {
    expect(fitsBosses(undefined, warmachine)).toBe(true)
    expect(fitsBosses([], warmachine)).toBe(true)
    expect(fitsBosses(['any'], warmachine)).toBe(true)
  })

  it('fits a villain named in the list', () => {
    expect(fitsBosses(['Dr Warmachine'], warmachine)).toBe(true)
    expect(fitsBosses(['Dr Warmachine'], abbot)).toBe(false)
  })

  it('fits a villain who has one of the listed tags', () => {
    expect(fitsBosses(['dragon'], naeruhn)).toBe(true)
    expect(fitsBosses(['dragon', 'machines'], warmachine)).toBe(true)
    expect(fitsBosses(['dragon'], abbot)).toBe(false)
  })
})

describe('fitsFamily', () => {
  it('fits every villain when the event has no minion family', () => {
    expect(fitsFamily(undefined, warmachine)).toBe(true)
  })

  it('fits only villains whose quests use that family', () => {
    expect(fitsFamily('skeletons', abbot)).toBe(true)
    expect(fitsFamily('skeletons', naeruhn)).toBe(true)
    expect(fitsFamily('skeletons', warmachine)).toBe(false)
    expect(fitsFamily('automatons', warmachine)).toBe(true)
    expect(fitsFamily('drakes', abbot)).toBe(false)
  })
})

describe('isForVillain', () => {
  it('needs both the bosses list and the family to fit', () => {
    const drakeHerald = makeTestEvent({ id: 'drake_herald', bosses: ['dragon'], family: 'drakes' })
    expect(isForVillain(drakeHerald, naeruhn)).toBe(true)
    expect(isForVillain(drakeHerald, abbot)).toBe(false)
    // Right family, wrong boss: a drake event only for some other dragon.
    expect(isForVillain({ ...drakeHerald, bosses: ['Old Smaug'] }, naeruhn)).toBe(false)
  })

  it('lets a plain event (no bosses, no family) show for everyone, as every old event did', () => {
    const wolves = makeTestEvent({ id: 'wolves' })
    for (const villain of [abbot, naeruhn, warmachine]) expect(isForVillain(wolves, villain)).toBe(true)
  })
})

describe('villainOf', () => {
  it('gathers a villain’s tags and minion families from the library', () => {
    const library = makeTestLibrary({
      villainTags: { Naeruhn: ['dragon'] },
      villainFamilies: { Naeruhn: ['skeletons', 'golems', 'drakes'] },
    })
    expect(villainOf('Naeruhn', library)).toEqual(naeruhn)
  })

  it('gives a villain with no families listed the skeleton family, like every villain before families', () => {
    expect(DEFAULT_FAMILIES).toEqual(['skeletons'])
    expect(villainOf('Someone new', makeTestLibrary())).toEqual({ name: 'Someone new', tags: [], families: ['skeletons'] })
  })
})
