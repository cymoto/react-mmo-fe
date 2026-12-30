/**
 * The Info tab's Previews page (admins only, see InfoScreen.tsx): a look at features that aren't
 * in the game yet, so they can be tried out before they're wired in. Each preview is one section,
 * picked with the sub-tabs at the top. Nothing on this page changes or saves the game.
 *
 * To add a preview, add an entry to PREVIEW_SECTIONS below: its sub-tab name and what it shows.
 */
import { useState, type ReactNode } from 'react'
import { classNames } from '../../shared/classNames'
import { NewGameBookPreview } from './NewGameBookPreview'
import { UniqueHeroesPreview } from './UniqueHeroesPreview'
import './previews.css'

/** One preview: its sub-tab's name and a function that draws it. */
interface PreviewSection {
  name: string
  show: () => ReactNode
}

/** Every preview, in sub-tab order. The first one is open when the page opens. */
const PREVIEW_SECTIONS: readonly PreviewSection[] = [
  { name: 'New game book', show: () => <NewGameBookPreview /> },
  { name: 'Unique heroes', show: () => <UniqueHeroesPreview /> },
]

export const PreviewsPage = () => {
  // Which preview is open, by name. useState keeps it while the page is open.
  const [openName, setOpenName] = useState(PREVIEW_SECTIONS[0].name)
  const open = PREVIEW_SECTIONS.find((section) => section.name === openName) ?? PREVIEW_SECTIONS[0]
  return (
    <div className="previews-page" data-testid="info-previews">
      <p className="shop-detail">Admins only. Features that aren't in the game yet; nothing here is saved.</p>
      <PreviewPicker current={open.name} onPick={setOpenName} />
      {open.show()}
    </div>
  )
}

/** The sub-tabs that pick a preview (the lighter sub-tab look, info-subtabs in info.css). */
const PreviewPicker = ({ current, onPick }: { current: string; onPick: (name: string) => void }) => {
  return (
    <div className="info-subtabs" role="group" aria-label="Previews">
      {PREVIEW_SECTIONS.map(({ name }) => (
        <button
          key={name}
          type="button"
          className={classNames('info-subtab', name === current && 'info-subtab-on')}
          aria-pressed={name === current}
          onClick={() => onPick(name)}
        >
          {name}
        </button>
      ))}
    </div>
  )
}
