/**
 * A spell tree: the Magic Academy's spells or the Temple's miracles, one column per
 * path (like Fire, Lightning, Ice), first step at the top. Each step is a card:
 * - unlocked: the usual store card, with a Teach button per adventurer;
 * - ready to unlock: an Unlock button with its price (greyed out until the kingdom can pay);
 * - locked: a note naming the step to unlock first.
 * The paths come from src/config/spellTrees.ts, so a new spell or path shows up here by itself.
 */
import type { SpellSchool } from '../../../battle/magic/spells'
import { SPELL_TREES, UNLOCK_PAID_WITH, type SpellPath } from '../../../config/spellTrees'
import { RESOURCE_LABELS } from '../../../map/resources'
import { SpellForSale } from '../SpellForSale'
import type { Game } from '../../useGame'
import './spellTree.css'

export const SpellTree = ({ school, game }: { school: SpellSchool; game: Game }) => {
  return (
    <>
      <KingdomSupplyLine school={school} game={game} />
      <div className="spell-tree">
        {SPELL_TREES[school].map((path) => (
          <SpellPathColumn key={path.id} path={path} game={game} />
        ))}
      </div>
    </>
  )
}

/** "The kingdom has 240 magic crystals to unlock spells with." */
const KingdomSupplyLine = ({ school, game }: { school: SpellSchool; game: Game }) => {
  const kind = UNLOCK_PAID_WITH[school]
  const what = school === 'spell' ? 'spells' : 'miracles'
  return (
    <p className="shop-detail">
      The kingdom has <strong>{Math.floor(game.state.map.supplies[kind])}</strong> {RESOURCE_LABELS[kind].toLowerCase()} to unlock {what} with.
      Unlocking is for every hero; teaching each one still costs copper.
    </p>
  )
}

/** One path as a column: its name, then each step's card, first to last. */
const SpellPathColumn = ({ path, game }: { path: SpellPath; game: Game }) => {
  return (
    <section className="spell-path" aria-label={`${path.name} path`}>
      <h3 className="spell-path-title">{path.name}</h3>
      <ol className="shop-list spell-path-steps">
        {path.steps.map((spell) => (
          <SpellForSale key={spell} spell={spell} game={game} />
        ))}
      </ol>
    </section>
  )
}
