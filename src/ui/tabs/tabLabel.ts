/** A tab's button text: its name, with the unread count on the Mail tab when there's mail to read, like "Mail (2)". */
export const tabLabel = (name: string, unreadMail: number): string => {
  return name === 'Mail' && unreadMail > 0 ? `Mail (${unreadMail})` : name
}
