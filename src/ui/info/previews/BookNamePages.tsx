/**
 * The new game book's last spread (see NewGameBookPreview.tsx): the words on the two names pages,
 * where you write your character's name on the left and your kingdom's name on the right in
 * handwriting on ruled lines, then press Begin. Without onChange the pages are only pictures
 * (the copies the turning leaf carries).
 */
import type { FormEvent } from 'react'
import { KINGDOM_NAME_MAX, PLAYER_NAME_MAX_LENGTH } from '../../../config/playerCharacter'
import { BookPage } from './BookPages'
import { bookPageNumber, canBegin, lastBookPage, type BookNames } from './newGameBook'

/** The last spread: write your name on the left page and your kingdom's on the right, then Begin. */
export const NamesSpread = ({ names, onChange, onBegin }: { names: BookNames; onChange: (names: BookNames) => void; onBegin: (event: FormEvent) => void }) => {
  return (
    // display: contents in the CSS lets the form's two pages sit side by side like any spread.
    <form className="book-names" onSubmit={onBegin}>
      <CharacterNamePage names={names} onChange={onChange} />
      <KingdomNamePage names={names} onChange={onChange} />
    </form>
  )
}

/** The names spread's left page, where you write your character's name. Without onChange it's only a picture of the page. */
export const CharacterNamePage = ({ names, onChange }: { names: BookNames; onChange?: (names: BookNames) => void }) => {
  return (
    <BookPage number={bookPageNumber(lastBookPage(), 'left')} side="left">
      <p>Here begins the chronicle of</p>
      <HandwrittenName
        label="Your character's name"
        value={names.character}
        maxLength={PLAYER_NAME_MAX_LENGTH}
        onChange={onChange && ((character) => onChange({ ...names, character }))}
      />
      <p>who came to the empty castle when the dead began to walk.</p>
    </BookPage>
  )
}

/** The names spread's right page: your kingdom's name and Begin. Without onChange it's only a picture of the page. */
export const KingdomNamePage = ({ names, onChange }: { names: BookNames; onChange?: (names: BookNames) => void }) => {
  return (
    <BookPage number={bookPageNumber(lastBookPage(), 'right')} side="right">
      <p>Keeper of the kingdom of</p>
      <HandwrittenName
        label="Your kingdom's name"
        value={names.kingdom}
        maxLength={KINGDOM_NAME_MAX}
        onChange={onChange && ((kingdom) => onChange({ ...names, kingdom }))}
      />
      {onChange ? (
        <button type="submit" className="book-begin" disabled={!canBegin(names)} data-testid="book-begin">
          Begin
        </button>
      ) : (
        <button type="button" className="book-begin" disabled={!canBegin(names)} tabIndex={-1}>
          Begin
        </button>
      )}
    </BookPage>
  )
}

/** A name box drawn as ink on a ruled line, so it reads as writing in the book. Without onChange it can't be typed in. */
const HandwrittenName = ({ label, value, maxLength, onChange }: { label: string; value: string; maxLength: number; onChange?: (value: string) => void }) => {
  return (
    <label className="book-name">
      <span className="book-name-label">{label}</span>
      <input
        className="book-ink"
        value={value}
        maxLength={maxLength}
        placeholder="write here"
        readOnly={!onChange}
        tabIndex={onChange ? undefined : -1}
        onChange={onChange && ((event) => onChange(event.target.value))}
      />
    </label>
  )
}
