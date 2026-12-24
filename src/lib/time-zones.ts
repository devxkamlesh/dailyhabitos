/** Time zones for showing and choosing. The rules for days are in ./habits/day. */

/** Browsers still use the old name of some cities. Both names work everywhere, so people are shown today's. */
const RENAMED: Record<string, string> = {
  'Africa/Asmera': 'Africa/Asmara',
  'America/Godthab': 'America/Nuuk',
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Atlantic/Faeroe': 'Atlantic/Faroe',
  'Europe/Kiev': 'Europe/Kyiv',
}
const current = (timeZone: string) => RENAMED[timeZone] ?? timeZone

/** The zone this browser is set to. */
export function browserTimeZone(): string | undefined {
  try {
    return current(Intl.DateTimeFormat().resolvedOptions().timeZone) || undefined
  } catch {
    return undefined
  }
}

/** Minutes ahead of UTC at a moment. India is 330. */
export function offsetMinutes(timeZone: string, at: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(at)
  const get = (type: string) => Number(parts.find((part) => part.type === type)!.value)
  const local = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'))
  return Math.round((local - Math.floor(at.getTime() / 60_000) * 60_000) / 60_000)
}

/**
 * Do two zones show the same clock, now and in half a year? Some places have two names (Asia/Calcutta and
 * Asia/Kolkata), and nobody should be asked to change from one to the other.
 */
export function sameClock(a: string, b: string, now = new Date()): boolean {
  const later = new Date(now.getTime() + 182 * 86_400_000)
  return a === b || [now, later].every((at) => offsetMinutes(a, at) === offsetMinutes(b, at))
}

/** `Asia/Ho_Chi_Minh` becomes `Ho Chi Minh`. */
export const cityOf = (timeZone: string) => timeZone.slice(timeZone.indexOf('/') + 1).replaceAll('_', ' ').replaceAll('/', ', ')

/** Every zone the browser knows, by part of the world, always including the one in use. */
export function zonesByRegion(inUse: string): [region: string, zones: string[]][] {
  const zones = new Set([...Intl.supportedValuesOf('timeZone').map(current), 'UTC', inUse])
  const regions = new Map<string, string[]>()
  for (const zone of [...zones].sort()) {
    const region = zone.includes('/') ? zone.split('/')[0] : 'Other'
    regions.set(region, [...(regions.get(region) ?? []), zone])
  }
  return [...regions].sort(([a], [b]) => Number(a === 'Other') - Number(b === 'Other') || a.localeCompare(b))
}
