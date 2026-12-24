import { formatAvatar, parseAvatar } from '@/lib/avatar'
import { toCsv } from '@/lib/auth/export'
import { hashPassword, verifyPassword } from '@/lib/auth/password'
import { safePath } from '@/lib/auth/safe-path'
import { buildCodeCookie, buildSessionCookie, readCodeCookie, renewSessionCookie, sessionExpiry, verifySessionCookie } from '@/lib/auth/session'
import { describeBrowser } from '@/lib/describe-browser'
import { isTimeZone } from '@/lib/habits/day'
import { cityOf, offsetMinutes, sameClock, zonesByRegion } from '@/lib/time-zones'

beforeAll(() => {
  process.env.SESSION_SECRET = 'a secret only for this test, long enough'
})

describe('where to go after logging in', () => {
  it.each(['/habits', '/settings?section=data', '/'])('allows %s', (path) => expect(safePath(path)).toBe(path))
  it.each(['//evil.com', '/\\evil.com', '/\t/evil.com', 'https://evil.com', 'javascript:alert(1)', '', null, undefined])(
    'sends %j to the dashboard', (path) => expect(safePath(path)).toBe('/dashboard')
  )
})

describe('passwords', () => {
  it('accepts only the right one, and never saves the same thing twice', async () => {
    const saved = await hashPassword('correct horse battery')
    expect(await verifyPassword('correct horse battery', saved)).toBe(true)
    expect(await verifyPassword('correct horse batterY', saved)).toBe(false)
    expect(await verifyPassword('', null)).toBe(false)
    expect(await hashPassword('correct horse battery')).not.toBe(saved)
  })
})

describe('cookies', () => {
  const id = '3f0c9f1e-0000-4000-8000-000000000001'

  it('cannot be swapped for each other', () => {
    expect(readCodeCookie(buildSessionCookie(id, sessionExpiry()).value)).toBeNull()
    expect(verifySessionCookie(buildCodeCookie(id).value)).toBeNull()
  })

  it('give ten minutes for the code', () => {
    expect(readCodeCookie(buildCodeCookie(id).value)).toBe(id)
    expect(readCodeCookie(buildCodeCookie(id, Date.now() - 11 * 60_000).value)).toBeNull()
  })

  it('are renewed once a day, for the same session', () => {
    const fresh = buildSessionCookie(id, sessionExpiry())
    expect(renewSessionCookie(fresh.value)).toBeNull()
    const old = buildSessionCookie(id, sessionExpiry(Date.now() - 2 * 86_400_000))
    const renewed = verifySessionCookie(renewSessionCookie(old.value)!.value)!
    expect(renewed.token).toBe(old.token)
    expect(renewed.expiresAt).toBeGreaterThan(Date.now() + 29 * 86_400_000)
  })
})

describe('time zones', () => {
  it('accepts places and not offsets', () => {
    expect(['Asia/Kolkata', 'UTC', 'America/Argentina/Ushuaia'].every(isTimeZone)).toBe(true)
    expect(['+05:30', 'Mars/Base', '', 'x'.repeat(65)].some(isTimeZone)).toBe(false)
  })

  it('knows the offset, with summer time', () => {
    expect(offsetMinutes('Asia/Kolkata', new Date('2026-12-24T12:00:30Z'))).toBe(330)
    expect(offsetMinutes('America/New_York', new Date('2026-12-24T03:00:00Z'))).toBe(-300)
    expect(offsetMinutes('America/New_York', new Date('2026-07-01T03:00:00Z'))).toBe(-240)
  })

  it('does not ask anyone to change between two names of one zone', () => {
    const now = new Date('2026-12-24T12:00:00Z')
    expect(sameClock('Asia/Calcutta', 'Asia/Kolkata', now)).toBe(true)
    // The same now, and an hour apart in summer.
    expect(sameClock('Europe/London', 'Africa/Accra', now)).toBe(false)
  })

  it('uses today\'s name of a city, and only names that Postgres and the browser know', () => {
    const zones = zonesByRegion('UTC').flatMap(([, names]) => names)
    expect(zones).toContain('Asia/Kolkata')
    expect(zones).not.toContain('Asia/Calcutta')
    expect(zones.filter((zone) => !isTimeZone(zone))).toEqual([])
  })

  it('always lists the one in use', () => {
    const zones = zonesByRegion('Asia/Calcutta').flatMap(([, names]) => names)
    expect(zones).toEqual(expect.arrayContaining(['Asia/Calcutta', 'UTC', 'Europe/Paris']))
    expect(cityOf('Asia/Ho_Chi_Minh')).toBe('Ho Chi Minh')
  })
})

describe('CSV files', () => {
  it('quotes what needs it, and never lets a spreadsheet run a note', () => {
    expect(toCsv(['a', 'b'], [{ a: 'say "hi", ok', b: '=HYPERLINK("x")' }, { a: -5, b: null }])).toBe(
      '\uFEFFa,b\r\n"say ""hi"", ok","\'=HYPERLINK(""x"")"\r\n-5,\r\n'
    )
  })
})

describe('avatars', () => {
  it('survive being saved, and nonsense becomes none', () => {
    const avatar = { style: 'pixel-art', seed: 'a:b' }
    expect(parseAvatar(formatAvatar(avatar))).toEqual(avatar)
    expect([null, '', 'plain'].map(parseAvatar)).toEqual([null, null, null])
  })
})

describe('names of browsers', () => {
  it.each([
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36 Edg/140.0', 'Edge on Windows', false],
    ['Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36', 'Chrome on Android', true],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1 (KHTML, like Gecko) Version/19.0 Mobile Safari/604.1', 'Safari on iPhone', true],
    [null, 'Unknown browser', false],
  ])('%s', (userAgent, name, phone) => expect(describeBrowser(userAgent)).toEqual({ name, phone }))
})
