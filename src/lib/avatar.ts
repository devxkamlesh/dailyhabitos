/** A drawn avatar: which style, and the text it is drawn from. Saved as `style:seed`. */
export interface Avatar {
  style: string
  seed: string
}

export function parseAvatar(saved: string | null): Avatar | null {
  const [, style, seed] = /^([a-z-]{1,30}):(.{1,64})$/.exec(saved ?? '') ?? []
  return style ? { style, seed } : null
}

export const formatAvatar = ({ style, seed }: Avatar) => `${style}:${seed}`
