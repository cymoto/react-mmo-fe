/**
 * The Previews page's Unique heroes section (admins only): a look at one unique hero (picked at
 * the top: every hero in src/config/uniqueHeroes.ts) the way the game shows her, all on one page:
 * - her standing sprite (used everywhere outside battle) playing every animation row, her battle
 *   sprite if she has one (Noelani on her horse) playing its own rows, her round portrait, and her
 *   dialogue portrait standing on the left and on the right (mirrored there, as in a story scene),
 * - her stats, her gear at every level with its upgrade price, and her abilities in plain words,
 * - any quest file left out of the game for being the wrong shape, and why (see uniqueHeroes/quests/questFiles.ts),
 * - a playable dialogue preview: pick any quest of her chain (every file in uniqueHeroes/quests/data/)
 *   and any scene of it, and it plays in the real dialogue box.
 *   Picking a choice follows the story to the next scene; a battle or an event shows as a one-line
 *   card with Continue (a battle goes on as if it was won). Restart goes back to the picked scene.
 *
 * Nothing here touches the real game: the dialogue follows the quest's data with the plain rules
 * in uniqueHeroPreview.ts, and its speakers read a throwaway sample game.
 *
 * The parts are in their own files beside this one: UniqueHeroLooks.tsx (sprites and portraits),
 * UniqueHeroNumbers.tsx (stats, gear and abilities) and UniqueHeroDialogue.tsx (the dialogue preview).
 */
import { useState } from 'react'
import { UNIQUE_HEROES, UNIQUE_HERO_IDS, type UniqueHeroId } from '../../../config/uniqueHeroes'
import { QUEST_FILE_PROBLEMS } from '../../../uniqueHeroes/quests/questBook'
import { classNames } from '../../shared/classNames'
import { UniqueHeroDialogue } from './UniqueHeroDialogue'
import { UniqueHeroLooks } from './UniqueHeroLooks'
import { UniqueHeroNumbers } from './UniqueHeroNumbers'

export const UniqueHeroesPreview = () => {
  // Which unique hero is showing. useState keeps it while the section is open.
  const [heroId, setHeroId] = useState<UniqueHeroId>(UNIQUE_HERO_IDS[0])
  return (
    <div className="unique-preview" data-testid="unique-hero-preview">
      <HeroPicker current={heroId} onPick={setHeroId} />
      <QuestFileProblems problems={QUEST_FILE_PROBLEMS} />
      {/* key: a new hero is a new page, so the dialogue preview starts again. */}
      <UniqueHeroLooks key={`looks-${heroId}`} heroId={heroId} />
      <UniqueHeroNumbers heroId={heroId} />
      <UniqueHeroDialogue key={`talk-${heroId}`} heroId={heroId} />
    </div>
  )
}

/** The quest files left out of the game for being the wrong shape, one line each saying where and why (nothing when there are none). */
const QuestFileProblems = ({ problems }: { problems: readonly string[] }) => {
  if (problems.length === 0) return null
  return (
    <div className="shop-card anim-card" role="alert">
      <h4>Quest files left out (fix these and save)</h4>
      <div className="story-outcome">
        {problems.map((problem, index) => (
          <p key={index}>{problem}</p>
        ))}
      </div>
    </div>
  )
}

/** One button per unique hero (the lighter sub-tab look). */
const HeroPicker = ({ current, onPick }: { current: UniqueHeroId; onPick: (id: UniqueHeroId) => void }) => {
  return (
    <div className="info-subtabs" role="group" aria-label="Unique heroes">
      {UNIQUE_HERO_IDS.map((id) => (
        <button key={id} type="button" className={classNames('info-subtab', id === current && 'info-subtab-on')} aria-pressed={id === current} onClick={() => onPick(id)}>
          {UNIQUE_HEROES[id].name}
        </button>
      ))}
    </div>
  )
}
