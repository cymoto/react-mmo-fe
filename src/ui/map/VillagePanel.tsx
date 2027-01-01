/**
 * The panel for the village the player clicked: what it makes per second and its
 * garrison's upkeep (above what it has stored), what it has stored, its
 * buildings (with a Build button for each), its garrison (once built), its
 * stockpile, its raid chances, and any festival, sickness or grateful mood going on.
 */
import { Fragment, useState, type ReactNode } from 'react'
import { BUILDINGS } from '../../config/buildings'
import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import { isUnderAttack } from '../../map/raids/fights'
import { garrisonLevel, hasGarrison } from '../../map/garrison/garrison'
import { BUILDING_KINDS, RESOURCE_KINDS, RESOURCE_LABELS, type BuildingKind, type ResourceKind } from '../../map/resources'
import { buildingCost, type Village } from '../../map/villages'
import { describeMood } from '../../map/villageMoods'
import { secondsUntilNextConvoy } from '../shared/text/countdowns'
import { formatDuration } from '../shared/text/formatDuration'
import type { Game } from '../useGame'
import { buildingHelpText } from './text/buildingHelp'
import { buildingPreview } from './text/buildingPreview'
import { buildingArt } from './buildingArt'
import { GarrisonPanel } from './GarrisonPanel'
import { villageUpkeep } from './text/garrisonText'
import { garrisonCardUpkeep } from './text/villageLabels'
import { StoredAmounts } from './HeldAmounts'
import { VillageOutput } from './VillageOutput'
import { unguardedRaidText } from './text/raidText'
import { rateText } from './text/rateText'
import { ResourceIcon } from './ResourceIcon'

/** What most parts of the panel are handed: the game (to read and send to) and the village. */
interface PanelPartProps {
  game: Game
  village: Village
}

export const VillagePanel = ({ game, village }: PanelPartProps) => {
  // Whether the garrison's own panel is open. Screen state only (not saved).
  const [garrisonOpen, setGarrisonOpen] = useState(false)
  // It can only be open once the garrison is built.
  const showGarrison = garrisonOpen && hasGarrison(village)
  return (
    <div className="village-panel">
      <h3>{village.name}</h3>
      <VillageNews game={game} village={village} />
      {/* Once the garrison is built, its panel shows the raid chances (with what the troops do about them). */}
      {!hasGarrison(village) && <p className="shop-detail">{unguardedRaidText(village)}</p>}
      <BuildingList game={game} village={village} garrisonOpen={showGarrison} onToggleGarrison={() => setGarrisonOpen(!showGarrison)} />
      <Stockpile game={game} village={village} />
    </div>
  )
}

/**
 * What's going on in the village: an attack, its mood, its upkeep and what it makes per second,
 * what it has stored, the next convoy, and any bandit camp.
 */
const VillageNews = ({ game, village }: PanelPartProps) => {
  const { clock } = game.state.map
  return (
    <>
      {isUnderAttack(game.state.fights, village.id) && <p className="under-attack">Under attack: defend it from your Mail.</p>}
      {village.mood && <p className={`village-mood village-mood-${village.mood.kind}`}>{describeMood(village.mood, clock)}</p>}
      <VillageOutput village={village} upkeep={villageUpkeep(game.state, village.id)} />
      <p className="shop-detail">
        Stored: <StoredAmounts stored={village.stored} />
      </p>
      <p className="shop-detail">
        Next convoy in {formatDuration(secondsUntilNextConvoy(clock))}, with everything above the stockpile.
      </p>
      {village.banditCamp && <BanditCampWarning />}
    </>
  )
}

/** A red note while bandits camp on the village's road. */
const BanditCampWarning = () => {
  return (
    <p className="village-mood village-mood-sickness">Bandits camp on this road, so its convoys are robbed much more often. A quest on the Quest board can clear them.</p>
  )
}

/**
 * A card per kind of building. A garrison that's already built gets a card
 * that opens its own panel instead of a Build button (a village has only one).
 * The open panel sits in the list right under the garrison's card (n).
 */
const BuildingList = ({
  game,
  village,
  garrisonOpen,
  onToggleGarrison,
}: PanelPartProps & { garrisonOpen: boolean; onToggleGarrison: () => void }) => {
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
const BuildingCard = ({ game, village, kind }: PanelPartProps & { kind: BuildingKind }) => {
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

/** How much of each resource the village keeps when its convoy leaves (a raid that gets past its troops takes what's stored). */
const Stockpile = ({ game, village }: PanelPartProps) => {
  const set = (resource: ResourceKind, amount: number) =>
    game.send({ type: 'setStockpile', village: village.id, resource, amount, player: LOCAL_PLAYER })
  return (
    <fieldset className="stockpile">
      <legend>Stockpile: what {village.name} keeps when its convoy leaves</legend>
      {RESOURCE_KINDS.map((kind) => (
        <label key={kind}>
          <ResourceIcon kind={kind} /> {RESOURCE_LABELS[kind]}
          <input type="number" min={0} step={1} value={village.stockpile[kind]} onChange={(event) => set(kind, Number(event.target.value))} />
        </label>
      ))}
    </fieldset>
  )
}
