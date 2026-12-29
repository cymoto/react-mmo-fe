/**
 * A village's garrison, opened from its Garrison card once it's built:
 * - its level, with an Upgrade button (each level gives room for more
 *   troops, cuts the raid chance and makes the troops tougher),
 * - how many troops it holds against its room, the raid chances, the
 *   troops' chance to beat off a raid by themselves, and the upkeep,
 * - one row per kind of troop: its picture, what it is and its battle
 *   numbers, how many are home and out, a Buy button, and how many of that
 *   kind ride with each convoy (the escort).
 *
 * The rules are in src/map/garrison/garrison.ts and garrisonActions.ts; this only
 * draws them and sends the player's choices (buyTroop, upgradeGarrison, setEscort).
 */
import { TROOP_KINDS, type TroopKind } from '../../config/troops'
import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import { upkeepPerDay } from '../../economy/upkeep'
import { canBuyTroop, canUpgradeGarrison, garrisonLevel, troopCap, troopPrice } from '../../map/garrison/garrison'
import type { Village } from '../../map/villages'
import { disabledFor } from '../shared/text/disabledFor'
import { ReasonNote } from '../shared/ReasonNote'
import { TroopPicture } from '../shared/TroopPicture'
import { TROOP_BLURBS, troopName, troopStatsText } from '../shared/text/troopWords'
import type { Game } from '../useGame'
import { escortStepLabel, troopCapText, troopsOut, troopWhereText, upgradeButtonText, upgradeNote, upkeepText, villageUpkeep } from './text/garrisonText'
import { defenseText, garrisonRaidText } from './text/raidText'

/** What every part of the panel is handed: the game (to read and send to) and the village whose garrison it is. */
interface PanelPartProps {
  game: Game
  village: Village
}

/** The parts of the panel that are about one kind of troop. */
interface TroopPartProps extends PanelPartProps {
  kind: TroopKind
}

export const GarrisonPanel = ({ game, village }: PanelPartProps) => {
  return (
    <section className="garrison-panel" aria-label={`${village.name}'s garrison`}>
      <h3>Garrison of {village.name}: level {garrisonLevel(village)}</h3>
      <UpgradeButton game={game} village={village} />
      <GarrisonOdds game={game} village={village} />
      <p className="shop-detail">
        Each convoy takes up to its escort of each kind from the troops at home. With fewer at home, it takes what it can.
      </p>
      <ul className="shop-list">
        {TROOP_KINDS.map((kind) => (
          <TroopRow key={kind} game={game} village={village} kind={kind} />
        ))}
      </ul>
    </section>
  )
}

/** Upgrade to the next level, greyed out (with the reason) when the player can't. */
const UpgradeButton = ({ game, village }: PanelPartProps) => {
  const reason = canUpgradeGarrison(game.state, village.id)
  const upgrade = () => game.send({ type: 'upgradeGarrison', village: village.id, player: LOCAL_PLAYER })
  return (
    <div className="button-row">
      <button type="button" className="buy-button" onClick={upgrade} {...disabledFor(reason)}>
        {upgradeButtonText(village)}
      </button>
      {/* At the top level the button already says so; any other reason (like not enough copper) shows beside it. */}
      <ReasonNote reason={upgradeNote(reason)} />
    </div>
  )
}

/** The numbers for the whole garrison: troops against room, raid chances, beating off raids, upkeep. */
const GarrisonOdds = ({ game, village }: PanelPartProps) => {
  const { state } = game
  return (
    <>
      <p className="shop-detail">{troopCapText(state, village)}</p>
      <p className="shop-detail">{garrisonRaidText(village)}</p>
      <p className="shop-detail">{defenseText(village)}</p>
      <p className="shop-detail">{upkeepText(villageUpkeep(state, village.id), upkeepPerDay(state))}</p>
    </>
  )
}

/** One kind of troop: picture, what it is, its numbers, where they are, Buy, and the escort setting. */
const TroopRow = ({ game, village, kind }: TroopPartProps) => {
  const home = village.troops[kind]
  const out = troopsOut(game.state, village.id, kind)
  return (
    <li className="shop-card troop-row">
      <TroopPicture kind={kind} />
      <div className="troop-row-text">
        <h3>{troopName(kind, 1)}</h3>
        <p className="shop-detail">{TROOP_BLURBS[kind]}</p>
        <p className="shop-detail">{troopStatsText(kind, garrisonLevel(village))}</p>
        <p className="shop-detail">{troopWhereText(home, out)}</p>
      </div>
      <div className="troop-row-buttons">
        <BuyTroopButton game={game} village={village} kind={kind} />
        <EscortSetting game={game} village={village} kind={kind} />
      </div>
    </li>
  )
}

/** Hire one more of this kind, greyed out with the reason (full, short of copper) when the player can't. */
const BuyTroopButton = ({ game, village, kind }: TroopPartProps) => {
  const reason = canBuyTroop(game.state, village.id, kind)
  const buy = () => game.send({ type: 'buyTroop', village: village.id, troop: kind, player: LOCAL_PLAYER })
  return (
    <>
      <button type="button" className="buy-button" onClick={buy} {...disabledFor(reason)}>
        Buy ({formatMoney(troopPrice(kind))})
      </button>
      <ReasonNote reason={reason} />
    </>
  )
}

/** How many of this kind ride with each convoy: − and + buttons around the number (0 up to the garrison's room). */
const EscortSetting = ({ game, village, kind }: TroopPartProps) => {
  const count = village.escort[kind]
  const cap = troopCap(village)
  // The rules keep the number between 0 and the cap too; the buttons just grey out at the ends.
  const set = (next: number) => game.send({ type: 'setEscort', village: village.id, troop: kind, count: next, player: LOCAL_PLAYER })
  return (
    <span className="escort-setting">
      Escort:
      <StepButton text="−" label={escortStepLabel(kind, 'fewer')} disabled={count <= 0} onClick={() => set(count - 1)} />
      <input
        type="number"
        min={0}
        max={cap}
        step={1}
        value={count}
        aria-label={`${troopName(kind, 2)} per convoy`}
        onChange={(event) => set(Number(event.target.value))}
      />
      <StepButton text="+" label={escortStepLabel(kind, 'more')} disabled={count >= cap} onClick={() => set(count + 1)} />
    </span>
  )
}

/** A small − or + button. `label` is what a screen reader says for it, since "−" alone says little. */
const StepButton = ({ text, label, disabled, onClick }: { text: string; label: string; disabled: boolean; onClick: () => void }) => {
  return (
    <button type="button" className="small-button" onClick={onClick} disabled={disabled} aria-label={label}>
      {text}
    </button>
  )
}
