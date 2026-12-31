import { describe, expect, it } from 'vitest'
import { frameScaleOf, frameStyle, oversizeBox, rowsOf, sheetSize, type SpriteLayout } from '../spriteSheets'

// A small layout like public/art/sprites/layout.json: 48 x 48 frames, 4 to a row.
const LAYOUT: SpriteLayout = {
  frame: 48,
  framesPerRow: 4,
  heroRows: ['idle', 'walk', 'swing', 'shoot-bow', 'shoot-gun', 'cast'],
  enemyRows: ['idle', 'attack'],
}

// (Where each sheet's url points is checked in sheetUrls.test.ts.)
describe('hero look sheets', () => {
  it('cuts hair and hero armor like any hero layer', () => {
    expect(rowsOf(LAYOUT, 'hair')).toEqual(LAYOUT.heroRows)
    expect(sheetSize(LAYOUT, 'heroArmor')).toEqual({ width: 192, height: 288 })
    expect(frameStyle(LAYOUT, 'hair', 'swing', 3).backgroundPosition).toBe('-144px -96px')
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
  it('is 4 frames wide, and 6 rows tall for hero layers or 2 for enemies', () => {
    expect(sheetSize(LAYOUT, 'body')).toEqual({ width: 192, height: 288 })
    expect(sheetSize(LAYOUT, 'armor')).toEqual({ width: 192, height: 288 })
    expect(sheetSize(LAYOUT, 'weapons')).toEqual({ width: 192, height: 288 })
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

  // The frame number often comes from a clock (time passed / time per frame), and a
  // browser clock can come out a hair below 0, between two frames, or NaN.
  it('wraps a frame number below 0 back round from the end of the row, never off the sheet', () => {
    // Frame -1 is the last frame of the row (column 3, 144px in).
    expect(frameStyle(LAYOUT, 'body', 'idle', -1).backgroundPosition).toBe('-144px 0px')
    expect(frameStyle(LAYOUT, 'body', 'idle', -4).backgroundPosition).toBe('0px 0px')
  })

  it('rounds a frame number between two frames down to the whole frame', () => {
    expect(frameStyle(LAYOUT, 'body', 'idle', 2.7).backgroundPosition).toBe('-96px 0px')
    expect(frameStyle(LAYOUT, 'body', 'idle', -0.2).backgroundPosition).toBe('-144px 0px')
  })

  it('shows the first frame for a frame number that is not a number (NaN or Infinity)', () => {
    expect(frameStyle(LAYOUT, 'body', 'idle', Number.NaN).backgroundPosition).toBe('0px 0px')
    expect(frameStyle(LAYOUT, 'body', 'idle', Number.POSITIVE_INFINITY).backgroundPosition).toBe('0px 0px')
  })

  it('wraps a very large frame number (a renderer counting for hours)', () => {
    expect(frameStyle(LAYOUT, 'body', 'idle', 1_000_001).backgroundPosition).toBe('-48px 0px')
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

// A unique hero's battle sheet (layout.json's battleSheets, like Noelani on her horse) has its own
// frame size and rows. It sits in the unique folder, beside her standing sheet.
describe('a battle sheet (its own frame size and rows)', () => {
  const WITH_MOUNT: SpriteLayout = { ...LAYOUT, unique: ['noelani'], battleSheets: { 'noelani-mounted': { frame: 64, rows: ['idle', 'walk', 'shoot'] } } }

  it('has its own rows, while a standing unique sheet keeps the hero rows', () => {
    expect(rowsOf(WITH_MOUNT, 'unique', 'noelani-mounted')).toEqual(['idle', 'walk', 'shoot'])
    expect(rowsOf(WITH_MOUNT, 'unique', 'noelani')).toEqual(LAYOUT.heroRows)
  })

  it('is 4 of its own frames wide and one of its rows tall per row', () => {
    expect(sheetSize(WITH_MOUNT, 'unique', 'noelani-mounted')).toEqual({ width: 256, height: 192 })
  })

  it('cuts its frames at its own size', () => {
    expect(frameStyle(WITH_MOUNT, 'unique', 'shoot', 2, 1, 'noelani-mounted')).toEqual({
      width: 64,
      height: 64,
      backgroundPosition: '-128px -128px',
      backgroundSize: '256px 192px',
    })
  })

  it('is drawn a third bigger than a hero frame (64 against 48), so its pixels are the same size', () => {
    expect(frameScaleOf(WITH_MOUNT, 'unique', 'noelani-mounted')).toBeCloseTo(4 / 3)
    expect(frameScaleOf(WITH_MOUNT, 'unique', 'noelani')).toBe(1)
    expect(frameScaleOf(WITH_MOUNT, 'body')).toBe(1)
  })
})

describe('oversizeBox', () => {
  it('stands a bigger frame on the same spot as a hero frame: bottom middle, spilling up and to both sides', () => {
    expect(oversizeBox(1.5)).toEqual({ left: '-25%', top: '-50%', width: '150%', height: '150%' })
  })

  it('leaves a frame of the usual size filling its box', () => {
    expect(oversizeBox(1)).toEqual({ left: '0%', top: '0%', width: '100%', height: '100%' })
  })
})
