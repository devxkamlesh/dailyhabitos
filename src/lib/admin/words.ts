/** Dates for admins, in their own time zone. The same on the server and in every browser. */

const format = (options: Intl.DateTimeFormatOptions) => (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat('en-US', { timeZone, month: 'short', day: 'numeric', year: 'numeric', ...options }).format(new Date(iso))

/** Dec 26, 2026 */
export const dateIn = format({})
/** Dec 26, 2026, 14:05 */
export const momentIn = format({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

/** 14:05 */
export const timeIn = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat('en-US', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso))

/** An address with these parts, leaving out the empty ones. */
export function link(path: string, parts: Record<string, string | null | undefined>): string {
  const query = new URLSearchParams(Object.entries(parts).filter((part): part is [string, string] => Boolean(part[1])))
  return query.size ? `${path}?${query}` : path
}
