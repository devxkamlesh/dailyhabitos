/**
 * Where to go after logging in, taken from a link. Only pages on this site are allowed: anything else would let
 * a link to our login page end on someone else's. Checking for a leading `//` is not enough, because browsers
 * read `/\evil.com` the same way, so this asks the URL parser where the path really goes.
 */
export function safePath(path: string | null | undefined, fallback = '/dashboard'): string {
  if (!path?.startsWith('/')) return fallback
  try {
    const url = new URL(path, 'http://here.invalid')
    return url.origin === 'http://here.invalid' ? url.pathname + url.search + url.hash : fallback
  } catch {
    return fallback
  }
}
