import { describe, expect, it } from 'vitest'
import { animationGroups, type CatalogLayout } from '../animationCatalog'
import { HAIR_STYLE_IDS, HERO_GENDERS, SKIN_TONE_IDS } from '../../config/heroLooks'

// A tiny made-up layout: two hero rows, two enemy rows, one of each sheet.
const layout: CatalogLayout = {
  frame: 48,
  framesPerRow: 4,
  heroRows: ['idle', 'swing', 'shoot-bow'],
  enemyRows: ['idle', 'attack'],
  armor: ['plate-armor'],
  weapons: [
    { id: 'short-sword', row: 'swing', rows: ['idle', 'swing'] },
    { id: 'old-bow', row: 'shoot-bow' },
    { id: 'great-hammer', row: 'swing', rows: ['idle', 'swing'] },
  ],
  enemies: ['skeleton'],
  effects: [{ id: 'arrow', size: 24, frames: 4 }],
}

// Names come from the game's config in the real screen; here a stand-in.
const names = { gear: (id: string) => `Gear ${id}`, enemy: (id: string) => `Enemy ${id}`, effect: (id: string) => `Effect ${id}` }

const groups = animationGroups(layout, names)
const group = (id: string) => groups.find((g) => g.id === id)!

describe('animationGroups', () => {
  it('marks a weapon that smashes (the great hammer) so the page also shows its whole fight-card smash', () => {
    expect(group('weapons').entries[2]).toMatchObject({ key: 'weapons-great-hammer', smash: true })
    expect(group('weapons').entries[0]).not.toHaveProperty('smash')
  })

  it('lists the groups in order: body, hero bodies, hair, armor, hero armor, unique heroes, weapons, enemies, effects', () => {
    expect(groups.map((g) => g.id)).toEqual(['body', 'heroBodies', 'hair', 'armor', 'heroArmor', 'uniqueHeroes', 'weapons', 'enemies', 'effects'])
  })

  it('shows each unique hero from her own whole sheet, playing every hero row, by her name', () => {
    const withNoelani = animationGroups({ ...layout, unique: ['noelani'] }, names).find((g) => g.id === 'uniqueHeroes')!
    expect(withNoelani.entries).toEqual([
      { type: 'figure', key: 'unique-noelani', label: 'Noelani', layers: [{ kind: 'unique', id: 'noelani' }], rows: ['idle', 'swing', 'shoot-bow'] },
    ])
    expect(group('uniqueHeroes').entries).toEqual([])
  })

  it('shows a unique hero’s battle sheet after her standing one, playing its own rows (Noelani on her horse)', () => {
    const withMount = animationGroups({ ...layout, unique: ['noelani'], battleSheets: { 'noelani-mounted': { frame: 64, rows: ['idle', 'walk', 'shoot'] } } }, names)
    const entries = withMount.find((g) => g.id === 'uniqueHeroes')!.entries
    expect(entries[1]).toEqual({
      type: 'figure',
      key: 'unique-noelani-mounted',
      label: 'Noelani in battle',
      layers: [{ kind: 'unique', id: 'noelani-mounted' }],
      rows: ['idle', 'walk', 'shoot'],
    })
  })

  it('shows the bare troops’ body playing every hero row', () => {
    expect(group('body').entries).toEqual([
      { type: 'figure', key: 'body', label: 'Body (troops and bandits)', layers: [{ kind: 'body' }], rows: ['idle', 'swing', 'shoot-bow'] },
    ])
  })

  it('shows every hero body (one per gender and skin), bald, playing every hero row', () => {
    const bodies = group('heroBodies').entries
    expect(bodies).toHaveLength(HERO_GENDERS.length * SKIN_TONE_IDS.length)
    expect(bodies[0]).toEqual({
      type: 'figure',
      key: 'heroBodies-male-pale',
      label: 'Man, pale skin',
      layers: [{ kind: 'body', id: 'male-pale' }],
      rows: ['idle', 'swing', 'shoot-bow'],
    })
  })

  it('shows every hair style once, on a body of its gender, going round the colors', () => {
    const hair = group('hair').entries
    expect(hair).toHaveLength(HAIR_STYLE_IDS.length)
    expect(hair[0]).toMatchObject({ key: 'hair-short', label: 'Short hair (pink)', layers: [{ kind: 'body', id: 'male-tan' }, { kind: 'hair', id: 'short-pink' }] })
    expect(hair.find((entry) => entry.key === 'hair-bob')).toMatchObject({ layers: [{ kind: 'body', id: 'female-tan' }, { kind: 'hair', id: expect.stringMatching(/^bob-/) }] })
  })

  it('shows each hero armor (no helmet or hood) worn by a hero in the default look', () => {
    const withHeroArmor = animationGroups({ ...layout, heroArmor: ['plate-armor'] }, names).find((g) => g.id === 'heroArmor')!
    expect(withHeroArmor.entries).toEqual([
      {
        type: 'figure',
        key: 'heroArmor-plate-armor',
        label: 'Gear plate-armor',
        layers: [{ kind: 'body', id: 'male-tan' }, { kind: 'heroArmor', id: 'plate-armor' }, { kind: 'hair', id: 'short-brown' }],
        rows: ['idle', 'swing', 'shoot-bow'],
      },
    ])
  })

  it('shows each armor worn over the body, playing every hero row', () => {
    expect(group('armor').entries).toEqual([
      {
        type: 'figure',
        key: 'armor-plate-armor',
        label: 'Gear plate-armor',
        layers: [{ kind: 'body' }, { kind: 'armor', id: 'plate-armor' }],
        rows: ['idle', 'swing', 'shoot-bow'],
      },
    ])
  })

  it('shows each weapon held by the body, playing only the rows its sheet draws (a sword never shoots)', () => {
    expect(group('weapons').entries[0]).toMatchObject({
      key: 'weapons-short-sword',
      label: 'Gear short-sword',
      layers: [{ kind: 'body' }, { kind: 'weapons', id: 'short-sword' }],
      rows: ['idle', 'swing'],
    })
  })

  it('falls back to every hero row for a weapon whose layout lists no rows', () => {
    expect(group('weapons').entries[1]).toMatchObject({ key: 'weapons-old-bow', rows: ['idle', 'swing', 'shoot-bow'] })
  })

  it('shows each enemy playing its own rows', () => {
    expect(group('enemies').entries[0]).toMatchObject({
      key: 'enemies-skeleton',
      label: 'Enemy skeleton',
      layers: [{ kind: 'enemies', id: 'skeleton' }],
      rows: ['idle', 'attack'],
    })
  })

  it('shows each projectile or spell effect on its own', () => {
    expect(group('effects').entries).toEqual([
      { type: 'effect', key: 'effects-arrow', label: 'Effect arrow', effect: { id: 'arrow', size: 24, frames: 4 } },
    ])
  })
})

describe('the real layout', () => {
  it('has a group entry for every sheet listed in layout.json', async () => {
    const real = (await import('../../../public/art/sprites/layout.json')).default as CatalogLayout
    const counts = animationGroups(real, names).map((g) => g.entries.length)
    expect(counts).toEqual([1, real.bodies!.length, HAIR_STYLE_IDS.length, real.armor.length, real.heroArmor!.length, real.unique!.length + Object.keys(real.battleSheets ?? {}).length, real.weapons.length, real.enemies.length, real.effects.length])
    expect(real.unique).toContain('noelani')
  })
})

describe('an enemy with extra rows', () => {
  it('plays its extra rows too (the dragon’s breathe)', () => {
    const withDragon = { ...layout, enemies: ['dragon'], enemyExtraRows: { dragon: ['breathe'] } }
    const dragon = animationGroups(withDragon, names).find((g) => g.id === 'enemies')!.entries[0]
    expect(dragon).toMatchObject({ key: 'enemies-dragon', rows: ['idle', 'attack', 'breathe'] })
  })
})
