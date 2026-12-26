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

/** Every style that can be drawn, with its name for people. */
export const AVATAR_STYLES = {
  'adventurer': 'Adventurer',
  'adventurer-neutral': 'Adventurer Neutral',
  'avataaars': 'Avataaars',
  'avataaars-neutral': 'Avataaars Neutral',
  'big-ears': 'Big Ears',
  'big-ears-neutral': 'Big Ears Neutral',
  'big-smile': 'Big Smile',
  'bottts': 'Robots',
  'bottts-neutral': 'Robots Neutral',
  'croodles': 'Croodles',
  'croodles-neutral': 'Croodles Neutral',
  'fun-emoji': 'Fun Emoji',
  'icons': 'Icons',
  'identicon': 'Identicon',
  'initials': 'Initials',
  'lorelei': 'Lorelei',
  'lorelei-neutral': 'Lorelei Neutral',
  'micah': 'Micah',
  'miniavs': 'Mini Avatars',
  'notionists': 'Notionists',
  'notionists-neutral': 'Notionists Neutral',
  'open-peeps': 'Open Peeps',
  'personas': 'Personas',
  'pixel-art': 'Pixel Art',
  'pixel-art-neutral': 'Pixel Art Neutral',
  'rings': 'Rings',
  'shapes': 'Shapes',
  'thumbs': 'Thumbs',
}
export type AvatarStyle = keyof typeof AVATAR_STYLES
export const isAvatarStyle = (style: unknown): style is AvatarStyle => typeof style === 'string' && Object.hasOwn(AVATAR_STYLES, style)

export const POPULAR_STYLES: AvatarStyle[] = ['adventurer', 'fun-emoji', 'pixel-art', 'bottts', 'lorelei', 'big-smile', 'micah', 'notionists', 'shapes', 'avataaars']

/** The picture. The server draws it (src/app/api/avatar), because the drawings of all styles are too large to send to a phone. */
export const avatarAddress = ({ style, seed }: Avatar) =>
  `/api/avatar?${new URLSearchParams({ style: isAvatarStyle(style) ? style : 'adventurer', seed })}`
