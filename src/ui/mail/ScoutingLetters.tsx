/**
 * The Mail tab's letters from scouting parties (see MailScreen.tsx): one card for each party that got
 * back, newest first, with what the letter says. They're only news, so there are no buttons.
 * The letters are written by the rules (src/quests/expeditions/scouting/scoutingReport.ts and
 * src/mail/scoutingLetters.ts); this only draws them.
 */
import type { ScoutingLetter } from '../../mail/scoutingLetters'

/** "Scouting parties" and a card for each letter, or nothing at all before any party has come back. */
export const ScoutingLetters = ({ letters }: { letters: ScoutingLetter[] }) => {
  if (letters.length === 0) return null
  return (
    <>
      <h3 className="section-title">Scouting parties</h3>
      <ul className="shop-list">
        {letters.map((letter) => (
          <ScoutingLetterCard key={letter.id} letter={letter} />
        ))}
      </ul>
    </>
  )
}

/** One letter: its heading, then each of its lines. */
const ScoutingLetterCard = ({ letter }: { letter: ScoutingLetter }) => {
  return (
    <li className="shop-card" data-testid="scouting-letter">
      <div>
        <h3>{letter.title}</h3>
        {letter.lines.map((line) => (
          <p key={line} className="shop-detail">
            {line}
          </p>
        ))}
      </div>
    </li>
  )
}
