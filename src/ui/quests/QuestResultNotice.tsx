/**
 * The notice on the quest board after a quest ends (see QuestScreen.tsx): "Welcome back"
 * with what the party brought home, or how the quest failed, and an OK button that clears it.
 */
import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import { gearInfo } from '../../gear/gear'
import type { QuestResult } from '../../quests/questRun'
import type { Game } from '../useGame'
import { capitalize } from '../shared/text/capitalize'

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
  if (result.fallenHero) return <>{result.fallenHero} fell on {result.name}, so the quest failed. The party came home with nothing.</>
  if (result.aidLost) return <>{result.name}: the aid was lost on the way, so the quest failed. The party came home with nothing.</>
  return <>Everyone fell on {result.name}. The party came home with nothing.</>
}

/** What a party that came home brought back (coins, experience, maybe an item), and what it changed on the map (a town it unlocked too). */
const HomecomingText = ({ result }: { result: QuestResult }) => {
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
