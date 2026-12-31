import { describe, expect, it } from 'vitest'
import { checkSheet, expectedSize, hasTransparency, knownSheets, pngSize } from '../checkSheet.mjs'

// A small layout like public/art/sprites/layout.json (weapons are listed with their attack row).
const LAYOUT = {
  frame: 48,
  framesPerRow: 4,
  heroRows: ['idle', 'walk', 'swing', 'shoot-bow', 'shoot-gun', 'cast'],
  enemyRows: ['idle', 'attack'],
  armor: ['plate-armor'],
  weapons: [{ id: 'short-sword', row: 'swing' }],
  enemies: ['skeleton'],
  effects: [{ id: 'arrow', size: 24, frames: 4 }],
}

/** The PNG colour types used below: 2 is plain colour (RGB, nothing see-through), 6 is colour with transparency (RGBA). */
const RGB = 2
const RGBA = 6

/**
 * Just enough of a PNG for its header: the 8-byte signature, then the IHDR chunk with width,
 * height and colour type (RGBA unless told otherwise). Byte 25 is the colour type.
 */
const fakePng = (width, height, colorType = RGBA) => {
  const bytes = Buffer.alloc(33)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes, 0)
  bytes.writeUInt32BE(13, 8) // the IHDR chunk's length
  bytes.write('IHDR', 12, 'ascii')
  bytes.writeUInt32BE(width, 16)
  bytes.writeUInt32BE(height, 20)
  bytes[24] = 8 // 8 bits per channel
  bytes[25] = colorType
  return bytes
}

/** A plain-colour PNG header followed by a tRNS chunk, which marks one colour as see-through. */
const fakePngWithTrns = (width, height) => {
  const trns = Buffer.alloc(4 + 4 + 6 + 4) // length, type, 6 bytes of data (an RGB colour), checksum
  trns.writeUInt32BE(6, 0)
  trns.write('tRNS', 4, 'ascii')
  return Buffer.concat([fakePng(width, height, RGB), trns])
}

describe('pngSize', () => {
  it('reads the width and height from the header, or gives null for a file that is not a PNG', () => {
    expect(pngSize(fakePng(192, 240))).toEqual({ width: 192, height: 240 })
    expect(pngSize(Buffer.from('GIF89a and some more bytes to be long enough'))).toBeNull()
  })
})

describe('knownSheets', () => {
  it('lists every tier sheet too (tiers/<id>@<tier>.png beside the Copper one), so a hand-drawn tier sheet is checked', () => {
    const tiered = { ...LAYOUT, heroArmor: ['plate-armor'], tiers: ['gold'], tieredWeapons: ['short-sword'], tieredHeroArmor: ['plate-armor'] }
    expect(knownSheets(tiered)).toContain('weapons/tiers/short-sword@gold.png')
    expect(knownSheets(tiered)).toContain('hero-armor/tiers/plate-armor@gold.png')
    expect(checkSheet(tiered, 'weapons/tiers/short-sword@gold.png', fakePng(192, 288)).problems).toEqual([])
  })

  it('lists every sheet the layout has, as paths inside the sprites folder', () => {
    expect([...knownSheets(LAYOUT)].sort()).toEqual(['armor/plate-armor.png', 'body.png', 'effects/arrow.png', 'enemies/skeleton.png', 'weapons/short-sword.png'])
  })
})

describe('the heroes’ own sheets', () => {
  const WITH_LOOKS = { ...LAYOUT, bodies: ['female-tan'], hair: ['bob-teal'], heroArmor: ['plate-armor'] }

  it('knows hero bodies, hair and hero armor by the layout lists', () => {
    const sheets = knownSheets(WITH_LOOKS)
    expect(sheets.has('body/female-tan.png')).toBe(true)
    expect(sheets.has('hair/bob-teal.png')).toBe(true)
    expect(sheets.has('hero-armor/plate-armor.png')).toBe(true)
  })

  it('wants them as tall as any hero layer', () => {
    expect(checkSheet(WITH_LOOKS, 'hair/bob-teal.png', fakePng(192, 288)).problems).toEqual([])
    expect(checkSheet(WITH_LOOKS, 'hero-armor/plate-armor.png', fakePng(192, 96)).problems[0]).toMatch(/should be 192 x 288/)
  })

  it('names the known hair sheets when the name matches none', () => {
    expect(checkSheet(WITH_LOOKS, 'hair/bob.png', fakePng(192, 288)).problems).toEqual(['is not the name of a sheet. Known hair sheets: bob-teal.png'])
  })
})

describe('the unique heroes’ own sheets', () => {
  const WITH_UNIQUE = { ...LAYOUT, unique: ['noelani'] }

  it('knows each unique hero sheet by the layout list, and wants it hero-sheet sized', () => {
    expect(knownSheets(WITH_UNIQUE).has('unique/noelani.png')).toBe(true)
    expect(checkSheet(WITH_UNIQUE, 'unique/noelani.png', fakePng(192, 288)).problems).toEqual([])
    expect(checkSheet(WITH_UNIQUE, 'unique/noelani.png', fakePng(192, 96)).problems[0]).toMatch(/should be 192 x 288/)
  })
})

describe('a unique hero’s battle sheet (its own frame size and rows, like Noelani on her horse)', () => {
  const WITH_MOUNT = { ...LAYOUT, unique: ['noelani'], battleSheets: { 'noelani-mounted': { frame: 64, rows: ['idle', 'walk', 'shoot'] } } }

  it('knows it by the layout’s battleSheets, in the unique folder', () => {
    expect(knownSheets(WITH_MOUNT).has('unique/noelani-mounted.png')).toBe(true)
  })

  it('wants its own frame size across and one of its rows down', () => {
    expect(expectedSize(WITH_MOUNT, 'unique/noelani-mounted.png')).toEqual({ width: 256, height: 192 })
    expect(checkSheet(WITH_MOUNT, 'unique/noelani-mounted.png', fakePng(256, 192)).problems).toEqual([])
  })

  it('spells out its own grid when the size is wrong', () => {
    const { problems } = checkSheet(WITH_MOUNT, 'unique/noelani-mounted.png', fakePng(192, 288))
    expect(problems).toEqual(['is 192 x 288 pixels, but should be 256 x 192 (4 frames of 64 across, 3 rows down: idle, walk, shoot)'])
  })
})

describe('expectedSize', () => {
  it('is 6 rows tall for the body, armor and weapons, and 2 rows tall for enemies', () => {
    expect(expectedSize(LAYOUT, 'body.png')).toEqual({ width: 192, height: 288 })
    expect(expectedSize(LAYOUT, 'weapons/short-sword.png')).toEqual({ width: 192, height: 288 })
    expect(expectedSize(LAYOUT, 'enemies/skeleton.png')).toEqual({ width: 192, height: 96 })
  })

  it('is taller for an enemy with extra rows (the dragon’s breathe)', () => {
    const withDragon = { ...LAYOUT, enemies: ['skeleton', 'dragon'], enemyExtraRows: { dragon: ['breathe'] } }
    expect(expectedSize(withDragon, 'enemies/dragon.png')).toEqual({ width: 192, height: 144 })
    expect(expectedSize(withDragon, 'enemies/skeleton.png')).toEqual({ width: 192, height: 96 })
  })
})

describe('checkSheet', () => {
  it('passes a known sheet of the right size', () => {
    expect(checkSheet(LAYOUT, 'armor/plate-armor.png', fakePng(192, 288))).toEqual({ file: 'armor/plate-armor.png', problems: [] })
  })

  it('says what size it should be when the size is wrong', () => {
    const { problems } = checkSheet(LAYOUT, 'enemies/skeleton.png', fakePng(192, 240))
    expect(problems).toEqual(['is 192 x 240 pixels, but should be 192 x 96 (4 frames of 48 across, 2 rows down: idle, attack)'])
  })

  it('names the known ids when the name matches no sheet', () => {
    const { problems } = checkSheet(LAYOUT, 'armor/plate.png', fakePng(192, 240))
    expect(problems).toEqual(['is not the name of a sheet. Known armor sheets: plate-armor.png'])
  })

  it('says so when a file is in a folder that holds no sheets', () => {
    const { problems } = checkSheet(LAYOUT, 'shields/round.png', fakePng(192, 240))
    expect(problems[0]).toMatch(/is not the name of a sheet. Sheets go in custom\/ \(body\.png\) or custom\/armor\/, custom\/weapons\/, custom\/enemies\//)
  })

  it('says so when the file is not a PNG', () => {
    const { problems } = checkSheet(LAYOUT, 'body.png', Buffer.from('not a picture at all, just words'))
    expect(problems).toEqual(['is not a PNG file'])
  })
})

describe('effect sheets', () => {
  it('should be one row: frames x size wide and size tall', () => {
    expect(expectedSize(LAYOUT, 'effects/arrow.png')).toEqual({ width: 96, height: 24 })
  })

  it('passes an effect sheet of the right size', () => {
    expect(checkSheet(LAYOUT, 'effects/arrow.png', fakePng(96, 24)).problems).toEqual([])
  })

  it('spells out the strip an effect sheet should be when its size is wrong', () => {
    const { problems } = checkSheet(LAYOUT, 'effects/arrow.png', fakePng(192, 48))
    expect(problems).toEqual(['is 192 x 48 pixels, but should be 96 x 24 (4 frames of 24 across, 1 row)'])
  })

  it('names the known effect sheets when the name is wrong', () => {
    const { problems } = checkSheet(LAYOUT, 'effects/arow.png', fakePng(96, 24))
    expect(problems).toEqual(['is not the name of a sheet. Known effects sheets: arrow.png'])
  })
})

describe('hasTransparency', () => {
  it('is true for a PNG saved with transparency (RGBA)', () => {
    expect(hasTransparency(fakePng(192, 288, RGBA))).toBe(true)
  })

  it('is false for a plain RGB PNG (a white or black background, nothing see-through)', () => {
    expect(hasTransparency(fakePng(192, 288, RGB))).toBe(false)
  })

  it('is true for a plain colour PNG with a tRNS chunk (one colour marked see-through)', () => {
    expect(hasTransparency(fakePngWithTrns(192, 288))).toBe(true)
  })
})

describe('a sheet with no see-through background', () => {
  it('is wrong, and says how to export it instead', () => {
    const { problems } = checkSheet(LAYOUT, 'armor/plate-armor.png', fakePng(192, 288, RGB))
    expect(problems).toEqual(['has no see-through background (it was saved without transparency). Erase the background and export a PNG with transparency (RGBA)'])
  })
})
