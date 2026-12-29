import { AccountsTable } from './AccountsTable'
import { AllowedEmails } from './AllowedEmails'
import { useAdminLists } from './useAdminLists'

/**
 * The Admin tab, only shown to the admin (the Worker says so in /api/me, and checks again on every
 * admin request). It lists every registered account, with buttons to give money or remove the
 * account, and the list of emails allowed to sign up.
 */
export const AdminScreen = ({ myEmail }: { myEmail: string }) => {
  const lists = useAdminLists()
  return (
    <section className="panel admin" aria-labelledby="admin-title" data-testid="admin-screen">
      <h2 id="admin-title">Admin</h2>
      {lists.status === 'loading' && <p className="shop-detail">Loading…</p>}
      {lists.status === 'error' && <p className="admin-error">Couldn't load the lists from the server.</p>}
      <AccountsTable accounts={lists.accounts} myEmail={myEmail} onChanged={lists.reload} />
      <AllowedEmails emails={lists.allowed} onChanged={lists.reload} />
    </section>
  )
}
