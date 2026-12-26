/** What people write to us: the contact page and the feedback pop-up in the app. */

export const KINDS = {
  support: 'Needs help',
  bug: 'Something is broken',
  feedback: 'Idea',
  business: 'Press or business',
  general: 'Something else',
} as const
export type Kind = keyof typeof KINDS

export const kindName = (kind: string) => KINDS[kind as Kind] ?? kind
