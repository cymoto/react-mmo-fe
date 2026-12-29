/**
 * A row of tier buttons: one small colored square per gear tier, Copper up to
 * Red diamond (see src/gear/gearTiers.ts). Clicking one picks that tier; the
 * picked one has a teal ring, and its name is written at the end of the row.
 * Used by the Armory and the Barracks gear picker. Which tier is picked is
 * the screen's own state; this only shows it and says when it changes.
 */
import { GEAR_TIER_IDS, tierColorOf, tierLabel, type GearTierId } from '../../gear/gearTiers'
import { classNames } from './classNames'

export const TierPicker = ({ picked, onPick }: { picked: GearTierId; onPick: (tier: GearTierId) => void }) => {
  return (
    <div className="tier-picker" role="group" aria-label="Tier">
      <span className="tier-picker-label">Tier:</span>
      {GEAR_TIER_IDS.map((tier) => (
        <button
          key={tier}
          type="button"
          className={classNames('tier-swatch', tier === picked && 'tier-swatch-on')}
          style={{ background: tierColorOf(tier) }}
          title={tierLabel(tier)}
          aria-label={tierLabel(tier)}
          aria-pressed={tier === picked}
          data-testid={`tier-${tier}`}
          onClick={() => onPick(tier)}
        />
      ))}
      <span className="tier-picker-name">{tierLabel(picked)}</span>
    </div>
  )
}
