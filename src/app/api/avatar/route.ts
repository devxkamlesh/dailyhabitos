/** GET /api/avatar?style=...&seed=...: a drawn avatar. The same two words always give the same picture, so browsers keep it. */

import { createAvatar, type Style } from '@dicebear/core'
import {
  adventurer,
  adventurerNeutral,
  avataaars,
  avataaarsNeutral,
  bigEars,
  bigEarsNeutral,
  bigSmile,
  bottts,
  botttsNeutral,
  croodles,
  croodlesNeutral,
  funEmoji,
  icons,
  identicon,
  initials,
  lorelei,
  loreleiNeutral,
  micah,
  miniavs,
  notionists,
  notionistsNeutral,
  openPeeps,
  personas,
  pixelArt,
  pixelArtNeutral,
  rings,
  shapes,
  thumbs,
} from '@dicebear/collection'
import type { NextRequest } from 'next/server'
import { isAvatarStyle, type AvatarStyle } from '@/lib/avatar'

const DRAWINGS = {
  'adventurer': adventurer,
  'adventurer-neutral': adventurerNeutral,
  'avataaars': avataaars,
  'avataaars-neutral': avataaarsNeutral,
  'big-ears': bigEars,
  'big-ears-neutral': bigEarsNeutral,
  'big-smile': bigSmile,
  'bottts': bottts,
  'bottts-neutral': botttsNeutral,
  'croodles': croodles,
  'croodles-neutral': croodlesNeutral,
  'fun-emoji': funEmoji,
  'icons': icons,
  'identicon': identicon,
  'initials': initials,
  'lorelei': lorelei,
  'lorelei-neutral': loreleiNeutral,
  'micah': micah,
  'miniavs': miniavs,
  'notionists': notionists,
  'notionists-neutral': notionistsNeutral,
  'open-peeps': openPeeps,
  'personas': personas,
  'pixel-art': pixelArt,
  'pixel-art-neutral': pixelArtNeutral,
  'rings': rings,
  'shapes': shapes,
  'thumbs': thumbs,
} satisfies Record<AvatarStyle, unknown>

export function GET(request: NextRequest) {
  const style = request.nextUrl.searchParams.get('style')
  const seed = request.nextUrl.searchParams.get('seed')
  if (!isAvatarStyle(style) || !seed || seed.length > 64) return new Response('No such picture', { status: 404 })
  return new Response(createAvatar(DRAWINGS[style] as Style<object>, { seed }).toString(), {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}
