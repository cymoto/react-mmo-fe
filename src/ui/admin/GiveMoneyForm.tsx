import { useState, type FormEvent } from 'react'
import { MONEY_TIERS, type MoneyTierId } from '../../config/money'
import { giveMoney, type AdminAccount } from './adminApi'
import { giftCountFrom } from './adminText'

/**
 * Give money to one account: an amount box, a picker of every metal and gem (copper to red diamond),
 * and a Give button. The gift waits on the server until that player's game syncs, then it's added
 * to their wallet with a "You got 5 gold" note. Only giving is possible, never taking away.
 */
export const GiveMoneyForm = ({ account }: { account: AdminAccount }) => {
  // Screen state: what's typed and picked, and a short line about the last gift.
  const [typed, setTyped] = useState('')
  const [tier, setTier] = useState<MoneyTierId>('gold')
  const [result, setResult] = useState<string | null>(null)

  const count = giftCountFrom(typed)
  // A <form>'s onSubmit runs on the Give button and on Enter in the box. preventDefault stops the browser reloading the page.
  const give = (event: FormEvent) => {
    event.preventDefault()
    if (count === null) return
    const gift = `${count} ${tierName(tier)}`
    giveMoney(account.googleId, tier, count)
      .then(() => {
        setResult(`Sent ${gift}.`)
        setTyped('')
      })
      .catch(() => setResult('That gift failed.'))
  }

  return (
    <form className="admin-give" onSubmit={give} aria-label={`Give money to ${account.email}`}>
      <input type="text" inputMode="numeric" placeholder="Amount" value={typed} onChange={(event) => setTyped(event.target.value)} aria-label="Amount" />
      <select value={tier} onChange={(event) => setTier(event.target.value as MoneyTierId)} aria-label="Metal or gem">
        {MONEY_TIERS.map((each) => (
          <option key={each.id} value={each.id}>
            {each.name}
          </option>
        ))}
      </select>
      <button type="submit" className="small-button" disabled={count === null}>
        Give
      </button>
      {result && <span className="shop-detail">{result}</span>}
    </form>
  )
}

/** The name players read for a tier, like "red diamond". */
const tierName = (tier: MoneyTierId): string => {
  return MONEY_TIERS.find((each) => each.id === tier)?.name ?? tier
}
