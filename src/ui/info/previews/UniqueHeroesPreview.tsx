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
 */
import { useMemo, useState } from 'react'
import { UNIQUE_HEROES, UNIQUE_HERO_IDS, type UniqueHeroId } from '../../../config/uniqueHeroes'
import type { GameState } from '../../../core/gameState'
import { formatMoney } from '../../../economy/money'
import { maxHp, STAT_INFO, STAT_NAMES } from '../../../heroes/stats'
import { rowsOf } from '../../../sprites/spriteSheets'
import { battleLayersOf, uniqueHeroLayers, type SpriteLayer } from '../../../sprites/unitSprites'
import { QUEST_FILE_PROBLEMS } from '../../../uniqueHeroes/quests/questBook'
import { choiceLabel } from '../../../uniqueHeroes/quests/choiceChecks'
import type { Scene, SceneId, UniqueQuest } from '../../../uniqueHeroes/quests/questTypes'
import { newUniqueAdventurer } from '../../../uniqueHeroes/uniqueHeroes'
import { SPRITE_LAYOUT } from '../../art/sprites'
import { SpriteFigure } from '../../battle/units/SpriteFigure'
import { classNames } from '../../shared/classNames'
import { HeroPortrait } from '../../shared/HeroPortrait'
import { DialogueBox } from '../../uniqueHeroes/DialogueBox'
import { DialoguePortrait } from '../../uniqueHeroes/DialoguePortrait'
import { uniqueHeroPortraitSrc } from '../../uniqueHeroes/speakers'
import {
  abilityLines,
  gearLevelRows,
  goOnInPreview,
  previewSampleState,
  previewScene,
  previewSceneIds,
  questPickerLabel,
  questsOfHero,
  sceneCardLine,
  startPreview,
  type DialoguePreviewStep,
} from './uniqueHeroPreview'

export const UniqueHeroesPreview = () => {
  // Which unique hero is showing. useState keeps it while the section is open.
  const [heroId, setHeroId] = useState<UniqueHeroId>(UNIQUE_HERO_IDS[0])
  return (
    <div className="unique-preview" data-testid="unique-hero-preview">
      <HeroPicker current={heroId} onPick={setHeroId} />
      <QuestFileProblems problems={QUEST_FILE_PROBLEMS} />
      {/* key: a new hero is a new page, so the dialogue preview starts again. */}
      <HeroLooks key={`looks-${heroId}`} heroId={heroId} />
      <HeroNumbers heroId={heroId} />
      <DialoguePreview key={`talk-${heroId}`} heroId={heroId} />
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

// ---------------------------------------------------------------------------
// How she looks
// ---------------------------------------------------------------------------

/** Her standing sprite and battle sprite in every row, her round portrait, and her dialogue portrait on both sides. */
const HeroLooks = ({ heroId }: { heroId: UniqueHeroId }) => {
  const hero = UNIQUE_HEROES[heroId]
  // useMemo makes the sample adventurer once per hero, not on every redraw.
  const adventurer = useMemo(() => newUniqueAdventurer(heroId), [heroId])
  const portrait = { kind: 'picture', src: uniqueHeroPortraitSrc(heroId), hero: adventurer } as const
  const battleSheetId = hero.battleSheet?.id
  return (
    <>
      <h3 className="section-title">{hero.name}</h3>
      <p className="shop-detail">{hero.looks}</p>
      <SpriteRows title={battleSheetId ? 'Standing sprite (everywhere outside battle)' : 'Battle sprite'} layers={uniqueHeroLayers(heroId)} rows={SPRITE_LAYOUT.heroRows} />
      {battleSheetId && <SpriteRows title="Battle sprite (the board and fight cards)" layers={battleLayersOf(hero.battleSheet, heroId)} rows={rowsOf(SPRITE_LAYOUT, 'unique', battleSheetId)} />}
      <div className="shop-card anim-card">
        <h4>Portraits</h4>
        <div className="unique-preview-portraits">
          <figure className="anim-cell">
            <span className="dialogue-round-portrait">
              <HeroPortrait adventurer={adventurer} />
            </span>
            <figcaption>round portrait</figcaption>
          </figure>
          <figure className="anim-cell">
            <DialoguePortrait portrait={portrait} name={hero.name} side="left" />
            <figcaption>dialogue, on the left</figcaption>
          </figure>
          <figure className="anim-cell">
            <DialoguePortrait portrait={portrait} name={hero.name} side="right" />
            <figcaption>dialogue, on the right (mirrored)</figcaption>
          </figure>
        </div>
      </div>
    </>
  )
}

/** One card: a sprite playing each of these rows, each labelled with the row's name (squeezed to fit its cell). */
const SpriteRows = ({ title, layers, rows }: { title: string; layers: SpriteLayer[]; rows: string[] }) => {
  return (
    <div className="shop-card anim-card">
      <h4>{title}</h4>
      <div className="anim-rows">
        {rows.map((row) => (
          <figure key={row} className="anim-cell">
            <div className="anim-figure">
              <SpriteFigure layers={layers} row={row} fit />
            </div>
            <figcaption>{row}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Her numbers
// ---------------------------------------------------------------------------

/** Her starting stats, her gear at each level, and what her kit does (pistols and Dash, or punch, flying and Fae talents). */
const HeroNumbers = ({ heroId }: { heroId: UniqueHeroId }) => {
  const hero = UNIQUE_HEROES[heroId]
  return (
    <>
      <div className="shop-card anim-card">
        <h4>Starting stats (level 1)</h4>
        <ul className="unique-preview-list">
          {STAT_NAMES.map((name) => (
            <li key={name}>
              {STAT_INFO[name].label} {hero.stats[name]}
            </li>
          ))}
          <li>HP {maxHp(hero.stats, 1)}</li>
        </ul>
      </div>
      <div className="shop-card anim-card">
        <h4>Gear levels</h4>
        <table className="unique-preview-table">
          <thead>
            <tr>
              <th>Level</th>
              <th>Price</th>
              <th>Weapon</th>
              <th>Outfit</th>
            </tr>
          </thead>
          <tbody>
            {gearLevelRows(heroId).map((row) => (
              <tr key={row.level}>
                <td>{row.level}</td>
                <td>{row.price === 0 ? 'Starts with it' : formatMoney(row.price)}</td>
                <td>
                  {row.weapon.name}: {row.weapon.detail}
                </td>
                <td>
                  {row.armor.name}: {row.armor.detail}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="shop-card anim-card">
        <h4>Abilities</h4>
        {abilityLines(heroId).map((line) => (
          <p key={line} className="unique-preview-line">
            {line}
          </p>
        ))}
      </div>
    </>
  )
}

// ---------------------------------------------------------------------------
// The dialogue preview
// ---------------------------------------------------------------------------

/** Pick a quest and a scene, then play through it in the real dialogue box. */
const DialoguePreview = ({ heroId }: { heroId: UniqueHeroId }) => {
  const quests = questsOfHero(heroId)
  // useMemo builds the throwaway game once per hero, so the speakers' portraits don't flicker.
  const sampleState = useMemo(() => previewSampleState(heroId), [heroId])
  const [questIndex, setQuestIndex] = useState(0)
  const story = quests[questIndex]
  const [startId, setStartId] = useState<SceneId>(story?.start ?? '')
  const [step, setStep] = useState<DialoguePreviewStep>(() => (story ? startPreview(story) : { sceneId: null, notes: [] }))
  // Counts restarts, so the dialogue box starts again at its first line even on the same scene.
  const [run, setRun] = useState(0)
  if (!story) return <p className="shop-detail">{UNIQUE_HEROES[heroId].name} has no quests yet.</p>

  /** Plays from this scene of this quest, from its first line. */
  const playFrom = (quest: UniqueQuest, sceneId: SceneId) => {
    setStartId(sceneId)
    setStep(startPreview(quest, sceneId))
    setRun(run + 1)
  }
  const pickQuest = (index: number) => {
    setQuestIndex(index)
    playFrom(quests[index], quests[index].start)
  }
  const goOn = (choice?: number, checkFails?: boolean) => setStep(goOnInPreview(story, step, choice, checkFails))
  return (
    <div className="shop-card anim-card unique-preview-dialogue">
      <h4>Dialogue preview</h4>
      <p className="shop-detail">Speaks as a sample character of your own. Nothing here changes your game.</p>
      <div className="button-row">
        <select aria-label="Quest" value={questIndex} onChange={(event) => pickQuest(Number(event.target.value))}>
          {quests.map((quest, index) => (
            <option key={quest.id} value={index}>
              {questPickerLabel(quest)}
            </option>
          ))}
        </select>
        <select aria-label="Scene" value={startId} onChange={(event) => playFrom(story, event.target.value)}>
          {previewSceneIds(story).map((id) => (
            <option key={id} value={id}>
              {id} ({story.scenes[id].kind})
            </option>
          ))}
        </select>
        <button type="button" className="small-button" onClick={() => playFrom(story, startId)}>
          Restart
        </button>
      </div>
      <PreviewNotes lines={step.notes} />
      <PreviewScene key={`${run}-${step.sceneId}`} story={story} scene={previewScene(story, step)} sampleState={sampleState} onGoOn={goOn} />
    </div>
  )
}

/** What the last choice did (its lines and its HP and reward changes), as the quest shows them. */
const PreviewNotes = ({ lines }: { lines: string[] }) => {
  if (lines.length === 0) return null
  return (
    <div className="story-outcome">
      {lines.map((line, index) => (
        <p key={index}>{line}</p>
      ))}
    </div>
  )
}

/** The scene showing: the real dialogue box, a one-line battle or event card, or the quest's end. */
const PreviewScene = ({
  story,
  scene,
  sampleState,
  onGoOn,
}: {
  story: UniqueQuest
  scene: Scene | undefined
  sampleState: GameState
  onGoOn: (choice?: number, checkFails?: boolean) => void
}) => {
  if (!scene) return <p className="story-outcome">The quest is won here, and {UNIQUE_HEROES[story.heroId].name} joins you. Restart to play it again.</p>
  if (scene.kind === 'dialogue') return <DialogueBox story={story} scene={scene} state={sampleState} onDone={onGoOn} />
  const choices = scene.kind === 'event' ? (scene.choices ?? []) : []
  return (
    <article className="story-card">
      <p>
        <strong>{sceneCardLine(scene)}</strong>
        {scene.kind === 'battle' && ' (Continue goes on as if it was won)'}
      </p>
      {choices.length > 0 ? (
        <div className="button-column story-choices">
          {/* A choice with a stat check gets two buttons here, so both ways can be previewed (nothing is rolled). */}
          {choices.map((choice, index) =>
            choice.check ? (
              <div key={index} className="button-row">
                <button type="button" className="small-button story-choice" onClick={() => onGoOn(index)}>
                  {choiceLabel(choice, null, [])}: passes
                </button>
                <button type="button" className="small-button story-choice" onClick={() => onGoOn(index, true)}>
                  fails
                </button>
              </div>
            ) : (
              <button key={index} type="button" className="small-button story-choice" onClick={() => onGoOn(index)}>
                {choice.label}
              </button>
            ),
          )}
        </div>
      ) : (
        <button type="button" className="buy-button" onClick={() => onGoOn()}>
          Continue
        </button>
      )}
    </article>
  )
}
