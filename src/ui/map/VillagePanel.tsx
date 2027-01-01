/**
 * The panel for the village the player clicked: what it makes per second and its
 * garrison's upkeep (above what it has stored), what it has stored, its
 * buildings (with a Build button for each), its garrison (once built), its
 * stockpile, its raid chances, and any festival, sickness or grateful mood going on.
 * The building cards are in VillageBuildings.tsx.
 */
import { useState } from 'react'
import { LOCAL_PLAYER } from '../../core/actions'
import { isUnderAttack } from '../../map/raids/fights'
import { hasGarrison } from '../../map/garrison/garrison'
import { RESOURCE_KINDS, RESOURCE_LABELS, type ResourceKind } from '../../map/resources'
import type { Village } from '../../map/villages'
import { describeMood } from '../../map/villageMoods'
import { secondsUntilNextConvoy } from '../shared/text/countdowns'
import { formatDuration } from '../shared/text/formatDuration'
import type { Game } from '../useGame'
import { villageUpkeep } from './text/garrisonText'
import { StoredAmounts } from './HeldAmounts'
import { VillageBuildings } from './VillageBuildings'
import { VillageOutput } from './VillageOutput'
import { unguardedRaidText } from './text/raidText'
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
      <VillageBuildings game={game} village={village} garrisonOpen={showGarrison} onToggleGarrison={() => setGarrisonOpen(!showGarrison)} />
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
