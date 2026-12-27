import { describe, expect, it } from 'vitest'
import { customSheetUrl, effectSheetUrl, frameStyle, placeholderSheetUrl, rowsOf, sheetSize, spriteSheetUrl, type SpriteLayout } from '../spriteSheets'

// A small layout like public/art/sprites/layout.json: 48 x 48 frames, 4 to a row.
const LAYOUT: SpriteLayout = {
  frame: 48,
  framesPerRow: 4,
  heroRows: ['idle', 'walk', 'swing', 'shoot-bow', 'shoot-gun', 'cast'],
  enemyRows: ['idle', 'attack'],
}

describe('placeholder and custom sheet urls', () => {
  it('puts the body sheet at the top of the sprites folder', () => {
    expect(placeholderSheetUrl('body')).toBe('/art/sprites/body.png')
    expect(customSheetUrl('body')).toBe('/art/sprites/custom/body.png')
  })

  it('puts armor, weapon and enemy sheets in their own folders', () => {
    expect(placeholderSheetUrl('armor', 'plate-armor')).toBe('/art/sprites/armor/plate-armor.png')
    expect(placeholderSheetUrl('weapons', 'short-sword')).toBe('/art/sprites/weapons/short-sword.png')
    expect(placeholderSheetUrl('enemies', 'skeleton')).toBe('/art/sprites/enemies/skeleton.png')
    expect(customSheetUrl('armor', 'plate-armor')).toBe('/art/sprites/custom/armor/plate-armor.png')
  })
})

describe('tiered gear sheet urls', () => {
  it('puts a tiered weapon or hero armor sheet in a tiers/ folder beside its Copper sheet, named id@tier', () => {
    expect(placeholderSheetUrl('weapons', 'short-sword@sapphire')).toBe('/art/sprites/weapons/tiers/short-sword@sapphire.png')
    expect(placeholderSheetUrl('heroArmor', 'plate-armor@redDiamond')).toBe('/art/sprites/hero-armor/tiers/plate-armor@redDiamond.png')
    expect(customSheetUrl('weapons', 'dagger@gold')).toBe('/art/sprites/custom/weapons/tiers/dagger@gold.png')
  })

  it('keeps a Copper item (no @) at its plain path', () => {
    expect(placeholderSheetUrl('weapons', 'dagger')).toBe('/art/sprites/weapons/dagger.png')
  })
})

describe('hero look sheet urls', () => {
  it('puts a hero body in the body folder, by its id, and keeps body.png for no id', () => {
    expect(placeholderSheetUrl('body', 'female-tan')).toBe('/art/sprites/body/female-tan.png')
    expect(customSheetUrl('body', 'female-tan')).toBe('/art/sprites/custom/body/female-tan.png')
    expect(placeholderSheetUrl('body')).toBe('/art/sprites/body.png')
  })

  it('puts hair in hair/ and hero armor in hero-armor/', () => {
    expect(placeholderSheetUrl('hair', 'bob-teal')).toBe('/art/sprites/hair/bob-teal.png')
    expect(placeholderSheetUrl('heroArmor', 'plate-armor')).toBe('/art/sprites/hero-armor/plate-armor.png')
    expect(customSheetUrl('heroArmor', 'plate-armor')).toBe('/art/sprites/custom/hero-armor/plate-armor.png')
  })

  it('uses a custom hero body, hair or hero armor sheet when one was dropped in', () => {
    const custom = new Set(['/art/sprites/custom/body/male-pale.png', '/art/sprites/custom/hair/long-pink.png', '/art/sprites/custom/hero-armor/chain-mail.png'])
    expect(spriteSheetUrl('body', 'male-pale', custom)).toBe('/art/sprites/custom/body/male-pale.png')
    expect(spriteSheetUrl('body', 'male-tan', custom)).toBe('/art/sprites/body/male-tan.png')
    expect(spriteSheetUrl('hair', 'long-pink', custom)).toBe('/art/sprites/custom/hair/long-pink.png')
    expect(spriteSheetUrl('heroArmor', 'chain-mail', custom)).toBe('/art/sprites/custom/hero-armor/chain-mail.png')
    // A troops' armor sheet with the same id is a different sheet.
    expect(spriteSheetUrl('armor', 'chain-mail', custom)).toBe('/art/sprites/armor/chain-mail.png')
  })

  it('needs an id for hair and hero armor', () => {
    expect(() => placeholderSheetUrl('hair')).toThrow(/needs an id/)
    expect(() => placeholderSheetUrl('heroArmor')).toThrow(/needs an id/)
  })

  it('cuts hair and hero armor like any hero layer', () => {
    expect(rowsOf(LAYOUT, 'hair')).toEqual(LAYOUT.heroRows)
    expect(sheetSize(LAYOUT, 'heroArmor')).toEqual({ width: 192, height: 288 })
    expect(frameStyle(LAYOUT, 'hair', 'swing', 3).backgroundPosition).toBe('-144px -96px')
  })
})

describe('spriteSheetUrl', () => {
  const custom = new Set(['/art/sprites/custom/armor/plate-armor.png', '/art/sprites/custom/body.png'])

  it('uses the custom sheet when one was dropped in', () => {
    expect(spriteSheetUrl('armor', 'plate-armor', custom)).toBe('/art/sprites/custom/armor/plate-armor.png')
    expect(spriteSheetUrl('body', undefined, custom)).toBe('/art/sprites/custom/body.png')
  })

  it('falls back to the placeholder when there is no custom sheet', () => {
    expect(spriteSheetUrl('weapons', 'short-sword', custom)).toBe('/art/sprites/weapons/short-sword.png')
    expect(spriteSheetUrl('body', undefined, new Set())).toBe('/art/sprites/body.png')
  })

  it("doesn't mix up a custom sheet of one kind with the same id of another kind", () => {
    const swordAsArmor = new Set(['/art/sprites/custom/armor/short-sword.png'])
    expect(spriteSheetUrl('weapons', 'short-sword', swordAsArmor)).toBe('/art/sprites/weapons/short-sword.png')
  })

  it('needs an id for every kind but the body', () => {
    expect(() => spriteSheetUrl('armor', undefined, custom)).toThrow(/needs an id/)
  })
})

describe('rowsOf', () => {
  it('gives enemy sheets their own rows and every hero layer the shared ones', () => {
    expect(rowsOf(LAYOUT, 'enemies')).toEqual(['idle', 'attack'])
    expect(rowsOf(LAYOUT, 'body')).toEqual(LAYOUT.heroRows)
    expect(rowsOf(LAYOUT, 'weapons')).toEqual(LAYOUT.heroRows)
  })
})

describe('sheetSize', () => {
  it('is 4 frames wide and 6 rows tall for hero layers', () => {
    expect(sheetSize(LAYOUT, 'body')).toEqual({ width: 192, height: 288 })
    expect(sheetSize(LAYOUT, 'armor')).toEqual({ width: 192, height: 288 })
    expect(sheetSize(LAYOUT, 'weapons')).toEqual({ width: 192, height: 288 })
  })

  it('is 4 frames wide and 2 rows tall for enemies', () => {
    expect(sheetSize(LAYOUT, 'enemies')).toEqual({ width: 192, height: 96 })
  })
})

describe('frameStyle', () => {
  it('shows the first frame of the first row at the top left', () => {
    expect(frameStyle(LAYOUT, 'body', 'idle', 0)).toEqual({
      width: 48,
      height: 48,
      backgroundPosition: '0px 0px',
      backgroundSize: '192px 288px',
    })
  })

  it('moves left one frame per column and up one frame per row', () => {
    // "swing" is the third hero row, so it starts 2 frames (96px) down.
    expect(frameStyle(LAYOUT, 'armor', 'swing', 3).backgroundPosition).toBe('-144px -96px')
  })

  it('uses the enemy rows for enemy sheets', () => {
    // "attack" is the second enemy row, but would not be a hero row at all.
    expect(frameStyle(LAYOUT, 'enemies', 'attack', 1).backgroundPosition).toBe('-48px -48px')
  })

  it('wraps the frame number, so a renderer can just keep counting up', () => {
    expect(frameStyle(LAYOUT, 'body', 'walk', 5).backgroundPosition).toBe('-48px -48px')
  })

  it('scales everything up for bigger pixels', () => {
    expect(frameStyle(LAYOUT, 'enemies', 'attack', 1, 2)).toEqual({
      width: 96,
      height: 96,
      backgroundPosition: '-96px -96px',
      backgroundSize: '384px 192px',
    })
  })

  it('refuses a row the sheet does not have', () => {
    expect(() => frameStyle(LAYOUT, 'enemies', 'cast', 0)).toThrow(/no "cast" row/)
  })
})

describe('effect sheets', () => {
  it('puts effect sheets in their own folder', () => {
    expect(effectSheetUrl('arrow', new Set())).toBe('/art/sprites/effects/arrow.png')
  })

  it('uses a custom effect sheet when one was dropped in', () => {
    const custom = new Set(['/art/sprites/custom/effects/arrow.png'])
    expect(effectSheetUrl('arrow', custom)).toBe('/art/sprites/custom/effects/arrow.png')
    expect(effectSheetUrl('fireball', custom)).toBe('/art/sprites/effects/fireball.png')
  })

  it('needs an effect id', () => {
    expect(() => placeholderSheetUrl('effects')).toThrow(/needs an id/)
  })
})

describe('enemy sheets with extra rows (the dragon’s breathe)', () => {
  const withDragon: SpriteLayout = { ...LAYOUT, enemyExtraRows: { dragon: ['breathe'] } }

  it('adds the extra rows after idle and attack, only for that enemy', () => {
    expect(rowsOf(withDragon, 'enemies', 'dragon')).toEqual(['idle', 'attack', 'breathe'])
    expect(rowsOf(withDragon, 'enemies', 'skeleton')).toEqual(['idle', 'attack'])
    // Layouts from before extra rows have none.
    expect(rowsOf(LAYOUT, 'enemies', 'dragon')).toEqual(['idle', 'attack'])
  })

  it('makes that sheet a row taller, and finds the extra row in it', () => {
    expect(sheetSize(withDragon, 'enemies', 'dragon')).toEqual({ width: 192, height: 144 })
    expect(frameStyle(withDragon, 'enemies', 'breathe', 1, 1, 'dragon').backgroundPosition).toBe('-48px -96px')
  })
})
