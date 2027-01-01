/**
 * The notice on the quest board (and the Expeditions board) after a quest or an expedition ends
 * (see QuestScreen.tsx): "Welcome back" with what the party brought home, or how it failed,
 * and an OK button that clears it.
 */
import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import { gearInfo } from '../../gear/gear'
import type { QuestResult } from '../../quests/questRun'
import type { Game } from '../useGame'
import { capitalize } from '../shared/text/capitalize'
import { expeditionHomecomingOf, isFailedExpedition, type ExpeditionHomecoming } from '../expeditions/expeditionView'
import { haulWords } from '../expeditions/expeditionWords'

/** "Welcome back" (or "everyone fell") with what the last quest brought home. */
export const ResultNotice = ({ result, game }: { result: QuestResult; game: Game }) => {
  const dismiss = () => game.send({ type: 'dismissQuestResult', player: LOCAL_PLAYER })
  return (
    <div className="away-notice">
      <p>
        <ResultText result={result} />
      </p>
      <button type="button" className="small-button" data-testid="quest-result-ok" onClick={dismiss}>
        OK
      </button>
    </div>
  )
}

/** How the last quest ended: what it brought home, or how it failed. */
const ResultText = ({ result }: { result: QuestResult }) => {
  if (result.cameHome) return <HomecomingText result={result} />
  // An expedition that failed (a fight lost, everyone fallen, or your own character fallen) brings no haul,
  // but the supplies it didn't use come back.
  if (isFailedExpedition(result)) return <FailedExpeditionText result={result} />
  if (result.fallenHero) return <>{result.fallenHero} fell on {result.name}, so the quest failed. The party came home with nothing.</>
  if (result.aidLost) return <>{result.name}: the aid was lost on the way, so the quest failed. The party came home with nothing.</>
  if (result.gaveUp) return <>You gave up on {result.name}, so the quest failed. The party came home with nothing.</>
  return <>Everyone fell on {result.name}. The party came home with nothing.</>
}

/** How a failed expedition ended: who fell if it was your own character, and that only the unused supplies came back. */
const FailedExpeditionText = ({ result }: { result: QuestResult }) => {
  const why = result.fallenHero ? <>{result.fallenHero} fell on {result.name}, so the expedition failed.</> : <>{result.name}: the expedition failed.</>
  return (
    <span data-testid="expedition-result-failed">
      {why} No haul came home, but the unused supplies did.
    </span>
  )
}

/** What a party that came home brought back (coins, experience, maybe an item), and what it changed on the map (a town it unlocked too). */
const HomecomingText = ({ result }: { result: QuestResult }) => {
  const expedition = expeditionHomecomingOf(result)
  if (expedition) return <ExpeditionHomeText result={result} expedition={expedition} />
  return (
    <>
      Back from {result.name} with <strong>{formatMoney(result.copper)}</strong> and{' '}
      <strong>{result.experience} experience</strong> each
      {result.loot && (
        <>
          , plus a <strong>{gearInfo(result.loot).name}</strong> (in the armory stash)
        </>
      )}
      .
      {result.aidDelivered && (
        <>
          {' '}
          {result.aidDelivered.kingdom} got your aid: <strong>{result.aidDelivered.cargo.food} food</strong> and <strong>{result.aidDelivered.cargo.medicine} medicine</strong>.
        </>
      )}
      {result.clearedCamp && <> The road to {result.clearedCamp} is clear of bandits.</>}
      {result.helpedVillage && <> Word of your help on the road reached {result.helpedVillage}, which is grateful for a while.</>}
      {result.recruitedHero && (
        <>
          {' '}
          <strong data-testid="quest-result-recruited">{result.recruitedHero}</strong> joins you! Find {result.recruitedHero} in the Barracks (no roster slot needed).
        </>
      )}
      {result.unlockedTown && (
        <>
          {' '}
          Your victory opened a new town: <strong data-testid="quest-result-unlocked">{capitalize(result.unlockedTown)}</strong> is unlocked on the Map.
        </>
      )}
    </>
  )
}

/** What an expedition brought home: its haul, into the kingdom's store like a convoy's load, and the experience. */
const ExpeditionHomeText = ({ result, expedition }: { result: QuestResult; expedition: ExpeditionHomecoming }) => {
  const { resource, amount } = expedition
  return (
    <>
      Back from {result.name} with <strong data-testid="expedition-result-haul">{haulWords(resource, amount)}</strong> for the kingdom and{' '}
      <strong>{result.experience} experience</strong> each.
    </>
  )
}
