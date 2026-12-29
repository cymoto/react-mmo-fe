import { useState } from 'react'
import { removeAccount, type AdminAccount } from './adminApi'
import { formatWhen, removeQuestion } from './adminText'
import { GiveMoneyForm } from './GiveMoneyForm'

/** Every registered account: email, when they joined and last saved, Give money, and Remove (not on your own row). */
export const AccountsTable = ({ accounts, myEmail, onChanged }: { accounts: AdminAccount[]; myEmail: string; onChanged: () => void }) => {
  return (
    <>
      <h3>Accounts ({accounts.length})</h3>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Email</th>
            <th>Joined</th>
            <th>Last saved</th>
            <th>Give money</th>
            <th aria-label="Remove" />
          </tr>
        </thead>
        <tbody>
          {accounts.map((account) => (
            <AccountRow key={account.googleId} account={account} isMine={sameEmail(account.email, myEmail)} onChanged={onChanged} />
          ))}
        </tbody>
      </table>
    </>
  )
}

/** One account's row. */
const AccountRow = ({ account, isMine, onChanged }: { account: AdminAccount; isMine: boolean; onChanged: () => void }) => {
  return (
    <tr data-testid={`admin-account-${account.email}`}>
      <td>
        {account.email}
        {isMine && <span className="shop-detail"> (you)</span>}
      </td>
      <td>{formatWhen(account.joinedAt)}</td>
      <td>{formatWhen(account.lastSavedAt)}</td>
      <td>
        <GiveMoneyForm account={account} />
      </td>
      <td>{!isMine && <RemoveAccountButton account={account} onRemoved={onChanged} />}</td>
    </tr>
  )
}

/**
 * Remove: asks first, naming the email ("Remove friend@example.com? ..."), since it can't be undone.
 * Yes deletes the account on the server and the list loads again.
 */
const RemoveAccountButton = ({ account, onRemoved }: { account: AdminAccount; onRemoved: () => void }) => {
  // Screen state only: whether the question is showing, and whether the last try failed.
  const [asking, setAsking] = useState(false)
  const [failed, setFailed] = useState(false)
  const remove = () => {
    removeAccount(account.googleId)
      .then(onRemoved)
      .catch(() => setFailed(true))
      .finally(() => setAsking(false))
  }
  if (!asking) {
    return (
      <>
        <button type="button" className="small-button small-button-danger" onClick={() => setAsking(true)}>
          Remove
        </button>
        {failed && <span className="admin-error"> Remove failed.</span>}
      </>
    )
  }
  return (
    <div className="admin-confirm">
      <p className="shop-detail">{removeQuestion(account.email)}</p>
      <div className="button-row">
        <button type="button" className="small-button small-button-danger" onClick={remove}>
          Yes, remove
        </button>
        <button type="button" className="small-button" onClick={() => setAsking(false)}>
          Cancel
        </button>
      </div>
    </div>
  )
}

/** True when two emails are the same, ignoring letter case and spaces (as the Worker does). */
const sameEmail = (a: string, b: string): boolean => {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}
