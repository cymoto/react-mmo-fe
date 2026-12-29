/**
 * The sea board: a grid of water tiles, rocks and ships.
 *
 * Each tile is a button (so it can be clicked or picked with the keyboard).
 * Highlights: teal tiles are where the picked ship can sail, red outlines are
 * targets for the order being aimed, and a faint orange band shows where a
 * broadside reaches. Ships are drawn in a 3/4 view, like the characters: side-on
 * when they face right (mirrored when they face left), from behind (the stern) when
 * they face up and from the front (the bow) when they face down, with a small flag in their side's
 * colour (teal for yours, red for the enemy's). A ship's hull sits in its tile and
 * its masts and sails stick up over the tile above. The tiles are drawn row by row,
 * top to bottom, so a lower ship's masts cover the tile behind it.
 * Each ship is drawn with its kind's own picture (a Transport, an Escort, a
 * pirate Raider...). At a port raid the far-left column is the port's beach
 * wall: stone wall tiles, with the wall cannons standing on some of them, and a
 * broken cannon where one was knocked out.
 * The course arrow shows the course the picked ship will sail; it follows the mouse
 * through onHover. Each step is green, yellow or red by how much of the ship's moves it
 * uses (CourseArrow.tsx), and the tiles its broadsides would reach from the arrow's end
 * turn red (laid over the teal where the ship could also sail), the way the land battles
 * show a bow's range while an archer picks where to walk (see naval/courseLook.ts).
 *
 * `children` are drawn over the whole board (the cannon shots and the rifle
 * card), in a layer the same size as the board.
 */
import type { CSSProperties, ReactNode } from 'react'
import { everyTile, sameTile, tileKey, type Tile } from '../../../battle/grid'
import { inBroadside } from '../../../naval/cannons'
import { courseCannonReach, courseStepColours } from '../../../naval/courseLook'
import { findShip, shipAt, type NavalBattle } from '../../../naval/navalBattle'
import { isBeach } from '../../../naval/sea'
import { isWallCannon } from '../../../naval/shipKinds'
import { hasAnythingLeft, shipOptions } from '../../../naval/shipOptions'
import type { Broadside, Ship } from '../../../naval/ships'
import { classNames } from '../../shared/classNames'
import { CourseArrow } from './CourseArrow'
import { NavalArt } from './NavalArt'
import { NAVAL_ART, shipPicture } from './navalArt'

interface SeaBoardProps {
  battle: NavalBattle
  selectedId: string | null
  reachable: Tile[]
  targets: Ship[]
  /** The broadside being aimed, to shade the tiles it reaches. */
  band: { ship: Ship; side: Broadside } | null
  /** The course arrow's tiles, starting on the picked ship's tile (fewer than 2 tiles: nothing drawn). */
  arrow: Tile[]
  onTile: (tile: Tile) => void
  /** The mouse moved onto a tile (or the keyboard focused it), so the arrow can follow. */
  onHover: (tile: Tile) => void
  /** Beach wall tiles whose wall cannon was knocked out (drawn as a broken cannon). Left out: none. */
  knockedOut?: Tile[]
  children?: ReactNode
}

export const SeaBoard = ({ battle, selectedId, reachable, targets, band, arrow, onTile, onHover, knockedOut = [], children }: SeaBoardProps) => {
  const { sea } = battle
  // everyTile wants a land map's shape; the sea has the same cols and rows, and no terrain lists.
  const tiles = everyTile({ cols: sea.cols, rows: sea.rows, walls: [], lakes: [], forests: [] })
  const reachableKeys = new Set(reachable.map(tileKey))
  const steering = selectedId ? findShip(battle, selectedId) : undefined
  const cannonKeys = new Set(steering ? courseCannonReach(battle, steering, arrow).map(tileKey) : [])
  return (
    // The outer box scrolls sideways when the board is wider than the screen (see naval.css).
    // --sea-cols is set on the outer box too, so it can leave room over the top row for its ships' masts (see naval.css).
    <div className="naval-board-scroll" style={{ '--sea-cols': sea.cols } as CSSProperties}>
      <div className="naval-board" style={{ '--sea-cols': sea.cols } as CSSProperties}>
        {tiles.map((tile) => {
          const ship = shipAt(battle, tile)
          const rock = sea.rocks.some((other) => sameTile(other, tile))
          const beach = isBeach(sea, tile)
          const broken = !ship && knockedOut.some((other) => sameTile(other, tile))
          return (
            <button
              key={tileKey(tile)}
              type="button"
              className={classNames(
                'naval-tile',
                rock && 'naval-rock',
                beach && 'naval-beach',
                reachTileClass(reachableKeys.has(tileKey(tile)), cannonKeys.has(tileKey(tile))),
                band && inBroadside(band.ship, band.side, tile) && 'naval-tile-band',
                ship && targets.includes(ship) && 'naval-tile-target',
                ship && ship.id === selectedId && 'naval-tile-selected',
              )}
              aria-label={tileLabel(tile, ship, rock, beach)}
              // For the smoke tests (see smoke/README.md): where the tile is and whether the picked ship can sail there.
              data-testid="sea-tile"
              data-x={tile.x}
              data-y={tile.y}
              data-reachable={reachableKeys.has(tileKey(tile))}
              data-target={Boolean(ship && targets.includes(ship))}
              onClick={() => onTile(tile)}
              onPointerEnter={() => onHover(tile)}
              onFocus={() => onHover(tile)}
            >
              {ship && <ShipOnBoard battle={battle} ship={ship} />}
              {broken && <NavalArt src={NAVAL_ART.wallCannonDown} className="naval-ship-art naval-wall-down" fallback="naval-ship-box" alt="" />}
            </button>
          )
        })}
        <CourseArrow path={arrow} colours={steering ? courseStepColours(steering, arrow) : []} cols={sea.cols} rows={sea.rows} />
        <div className="naval-overlay">{children}</div>
      </div>
    </div>
  )
}

/**
 * The class for a tile the picked ship could sail to (teal), that its broadsides would reach
 * from the arrow's end (red), or both (red laid over teal). Null for neither.
 */
const reachTileClass = (canSailThere: boolean, inCannonReach: boolean): string | null => {
  if (inCannonReach) return canSailThere ? 'naval-tile-reach-cannon' : 'naval-tile-cannon'
  return canSailThere ? 'naval-tile-reachable' : null
}

/**
 * A ship's picture (its kind's up or down picture when it faces up or down, or its side-on picture,
 * mirrored when it faces left; see shipPicture in navalArt.ts. It stands 1.5 tiles
 * tall so its masts rise over the tile above), its side's flag, and a thin hull bar (those two stay
 * on its own tile). Your ships
 * with nothing left to do are dimmed. A wall cannon gets no flag: it's always yours, on the wall.
 * The sailing playback (playback/ShipGlide.tsx) draws a gliding ship with this too.
 */
export const ShipOnBoard = ({ battle, ship }: { battle: NavalBattle; ship: Ship }) => {
  const spent = ship.side === 'player' && !hasAnythingLeft(shipOptions(battle, ship))
  const picture = shipPicture(ship)
  return (
    <span className={classNames('naval-ship', `naval-ship-${ship.side}`, spent && 'naval-ship-spent')} data-testid="sea-ship" data-side={ship.side}>
      <NavalArt src={picture.src} className={shipArtClass(ship, picture.mirrored)} fallback={`naval-ship-box naval-facing-${ship.facing}`} />
      {!isWallCannon(ship) && <span className="naval-flag" />}
      <span className="naval-hull-bar">
        <span style={{ width: `${(ship.hull / ship.maxHull) * 100}%` }} />
      </span>
    </span>
  )
}

/** The picture's CSS classes: a ship is drawn tall (masts over the tile above) and mirrored when it faces left; a wall cannon fits its tile. */
const shipArtClass = (ship: Ship, mirrored: boolean): string => {
  return classNames('naval-ship-art', !isWallCannon(ship) && 'naval-ship-tall', mirrored && 'naval-ship-mirrored')
}

const tileLabel = (tile: Tile, ship: Ship | undefined, rock: boolean, beach: boolean): string => {
  const where = `${tile.x + 1},${tile.y + 1}`
  if (ship && isWallCannon(ship)) return `${ship.name} on the beach wall at ${where}`
  if (ship) return `${ship.name} (${ship.side === 'player' ? 'yours' : 'enemy'}) at ${where}, facing ${ship.facing}`
  if (beach) return `Beach wall at ${where}`
  return rock ? `Rock at ${where}` : `Water at ${where}`
}
