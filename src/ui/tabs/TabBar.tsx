/**
 * The tabs along the top of the page (App.tsx): the main tab bar, and Info
 * and Settings (and Admin, for the admin) in the top right corner.
 */
import { classNames } from '../shared/classNames'
import { tabLabel } from './tabLabel'
import { cornerTabsFor, TAB_LAYOUT, tabIconUrl, type ScreenName, type TabGroup } from './tabLayout'

/**
 * The tab buttons, laid out as TAB_LAYOUT says (see tabLayout.ts): single tabs, and the
 * Unit management group with its own label around its tabs. The open tab is highlighted.
 */
export const TabBar = ({ current, onPick, unreadMail }: { current: ScreenName; onPick: (screen: ScreenName) => void; unreadMail: number }) => {
  return (
    <nav className="tabs" aria-label="Screens">
      {TAB_LAYOUT.map((item) =>
        typeof item === 'string' ? (
          <TabButton key={item} name={item} current={current} onPick={onPick} unreadMail={unreadMail} />
        ) : (
          <TabGroupBox key={item.group} group={item} current={current} onPick={onPick} unreadMail={unreadMail} />
        ),
      )}
    </nav>
  )
}

/** Info and Settings, on their own in the top right corner of the page, and Admin after them for the admin. */
export const CornerTabs = ({ current, onPick, isAdmin }: { current: ScreenName; onPick: (screen: ScreenName) => void; isAdmin: boolean }) => {
  return (
    <nav className="corner-tabs" aria-label="Info and settings">
      {cornerTabsFor(isAdmin).map((name) => (
        <TabButton key={name} name={name} current={current} onPick={onPick} unreadMail={0} />
      ))}
    </nav>
  )
}

interface TabProps {
  current: ScreenName
  onPick: (screen: ScreenName) => void
  unreadMail: number
}

/** A labeled box around a group of tabs, like Unit management. */
const TabGroupBox = ({ group, ...tabProps }: TabProps & { group: TabGroup }) => {
  return (
    <div className="tab-group" role="group" aria-label={group.group}>
      <span className="tab-group-label">
        <img className="tab-icon" src={tabIconUrl(group.group)} alt="" />
        {group.group}
      </span>
      <div className="tab-group-tabs">
        {group.screens.map((name) => (
          <TabButton key={name} name={name} {...tabProps} />
        ))}
      </div>
    </div>
  )
}

/** One tab: its icon and name. The Mail tab shows how many letters are unread, like "Mail (2)". */
const TabButton = ({ name, current, onPick, unreadMail }: TabProps & { name: ScreenName }) => {
  return (
    <button
      type="button"
      className={classNames('tab', name === current && 'tab-active')}
      aria-current={name === current ? 'page' : undefined}
      // data-testid is a name for the smoke tests to find this button by (see smoke/README.md). Players never see it.
      data-testid={`tab-${name}`}
      onClick={() => onPick(name)}
    >
      <img className="tab-icon" src={tabIconUrl(name)} alt="" />
      {tabLabel(name, unreadMail)}
    </button>
  )
}
