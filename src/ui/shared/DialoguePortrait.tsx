/**
 * A speaker's big dialogue portrait (96 x 128 pixels, shown bigger with hard pixel edges), for the
 * story scenes' text box. `side` says which side of the screen it stands on: the picture is drawn
 * facing right, so on the right side it's mirrored to face the middle (see src/sprites/dialoguePortraits.ts).
 * Its size on screen is set in CSS (.dialogue-portrait in shared/sprites.css).
 */
import { isPortraitMirrored, type PortraitSide } from '../../sprites/dialoguePortraits'
import { dialoguePortraitUrl } from '../art/portraits'

export const DialoguePortrait = ({ id, name, side }: { id: string; name: string; side: PortraitSide }) => {
  const className = isPortraitMirrored(side) ? 'dialogue-portrait dialogue-portrait-mirrored' : 'dialogue-portrait'
  return <img className={className} src={dialoguePortraitUrl(id)} alt={`${name}'s portrait`} width={96} height={128} />
}
