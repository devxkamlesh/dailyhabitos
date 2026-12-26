/** What each kind of admin may do. Safe to use in the browser, where it only decides what to show. */

export const ROLES = ['owner', 'editor', 'support'] as const
export type Role = (typeof ROLES)[number]

export type Area = 'overview' | 'users' | 'blog' | 'messages' | 'newsletter' | 'health' | 'roles'

const MAY: Record<Role, readonly Area[]> = {
  owner: ['overview', 'users', 'blog', 'messages', 'newsletter', 'health', 'roles'],
  editor: ['overview', 'blog'],
  support: ['overview', 'users', 'messages', 'newsletter'],
}

export const may = (role: Role, area: Area) => MAY[role].includes(area)

export const ROLE_WORDS: Record<Role, { name: string; text: string }> = {
  owner: { name: 'Owner', text: 'Everything, including who is an admin' },
  editor: { name: 'Editor', text: 'Writes the blog' },
  support: { name: 'Support', text: 'Users, messages and the newsletter list' },
}
