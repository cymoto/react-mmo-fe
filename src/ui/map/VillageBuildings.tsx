/**
 * The village panel's building list (see VillagePanel.tsx): a card per kind of building with its
 * picture, how many the village has, what each makes (or does), its price and a Build button.
 * A garrison that's already built gets a card that opens its own panel instead.
 */
import { Fragment, type ReactNode } from 'react'
import { BUILDINGS } from '../../config/buildings'
import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import { garrisonLevel, hasGarrison } from '../../map/garrison/garrison'
import { BUILDING_KINDS, RESOURCE_LABELS, type BuildingKind } from '../../map/resources'
import { buildingCost, type Village } from '../../map/villages'
import type { Game } from '../useGame'
import { buildingArt } from './buildingArt'
import { GarrisonPanel } from './GarrisonPanel'
import { ResourceIcon } from './ResourceIcon'
import { buildingHelpText } from './text/buildingHelp'
import { buildingPreview } from './text/buildingPreview'
import { villageUpkeep } from './text/garrisonText'
import { garrisonCardUpkeep } from './text/villageLabels'
import { rateText } from './text/rateText'

/**
 * A card per kind of building. A garrison that's already built gets a card
 * that opens its own panel instead of a Build button (a village has only one).
 * The open panel sits in the list right under the garrison's card (n).
 */
export const VillageBuildings = ({
  game,
  village,
  garrisonOpen,
  onToggleGarrison,
}: { game: Game; village: Village; garrisonOpen: boolean; onToggleGarrison: () => void }) => {
  return (
    <ul className="shop-list">
      {BUILDING_KINDS.map((kind) =>
        kind === 'garrison' && hasGarrison(village) ? (
          // A Fragment (<Fragment>...</Fragment>) groups the card and its panel without adding a wrapper element.
          <Fragment key={kind}>
            <GarrisonCard village={village} upkeep={villageUpkeep(game.state, village.id)} open={garrisonOpen} onToggle={onToggleGarrison} />
            {garrisonOpen && (
              <li className="garrison-panel-row" data-testid="garrison-panel-row">
                <GarrisonPanel game={game} village={village} />
              </li>
            )}
          </Fragment>
        ) : (
          <BuildingCard key={kind} game={game} village={village} kind={kind} />
        ),
      )}
    </ul>
  )
}

/**
 * The Garrison's card once it's built: its level and a button to open (or
 * close) the garrison's own panel, where troops are hired and set as escorts.
 */
const GarrisonCard = ({ village, upkeep, open, onToggle }: { village: Village; upkeep: number; open: boolean; onToggle: () => void }) => {
  return (
    <li className="shop-card">
      <div>
        <h3>{BUILDINGS.garrison.name}</h3>
        <p className="shop-detail">Built, level {garrisonLevel(village)}. Hire troops and pick each convoy's escort inside.</p>
        <p className="shop-detail">{garrisonCardUpkeep(upkeep)}</p>
      </div>
      <button type="button" className="buy-button" onClick={onToggle} aria-expanded={open}>
        {open ? 'Close garrison' : 'Open garrison'}
      </button>
    </li>
  )
}

/** One building: how many there are, what each makes (or, for a garrison or stable, what it does), its price and a Build button. */
const BuildingCard = ({ game, village, kind }: { game: Game; village: Village; kind: BuildingKind }) => {
  const cost = buildingCost(village, kind)
  const preview = buildingPreview(village, kind)
  const build = () => game.send({ type: 'buyBuilding', village: village.id, building: kind, player: LOCAL_PLAYER })
  return (
    // data-testid and data-count are for the smoke tests (see smoke/README.md), like "building-copperMine".
    <li className="shop-card" data-testid={`building-${kind}`}>
      <BuildingPicture kind={kind}>
        <h3>{BUILDINGS[kind].name}</h3>
        <p className="shop-detail" data-testid={`building-count-${kind}`} data-count={village.buildings[kind]}>
          Here: {village.buildings[kind]}
        </p>
        <p className="shop-detail">
          <WhatItDoes kind={kind} />
        </p>
        {preview && <p className="shop-detail">{preview}</p>}
        <p className="shop-detail">
          Price: <strong>{formatMoney(cost)}</strong>
        </p>
      </BuildingPicture>
      {/* Greyed out until you have enough coins. The rules also refuse a build you can't afford. */}
      <button type="button" className="buy-button" data-testid={`build-${kind}`} onClick={build} disabled={game.state.copper < cost}>
        Build
      </button>
    </li>
  )
}

/**
 * A building card's words, with the building's picture to their left. `children` is
 * whatever is written between <BuildingPicture> and </BuildingPicture>: here, the card's words.
 */
const BuildingPicture = ({ kind, children }: { kind: BuildingKind; children: ReactNode }) => {
  return (
    <div className="item-details">
      <img className="building-art item-art" src={buildingArt(kind)} alt="" />
      <div>{children}</div>
    </div>
  )
}

/** "Each makes [copper] 1 copper per second", or, for a building that makes nothing, what it does instead. */
const WhatItDoes = ({ kind }: { kind: BuildingKind }) => {
  const { makes, perSecond } = BUILDINGS[kind]
  if (!makes) return <>{buildingHelpText(kind)}</>
  return (
    <>
      Each makes <ResourceIcon kind={makes} /> {rateText(perSecond)} {RESOURCE_LABELS[makes].toLowerCase()} per second
    </>
  )
}
