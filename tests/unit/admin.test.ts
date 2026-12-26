import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { addressAllowed } from '@/lib/admin/access'
import { may, ROLES, type Area } from '@/lib/admin/roles'
import { slugOf } from '@/lib/markdown'

afterEach(() => { jest.restoreAllMocks() })

describe('who gets into the admin area', () => {
  it('gives each role its own part', () => {
    const areas: Area[] = ['overview', 'users', 'blog', 'messages', 'newsletter', 'health', 'roles']
    const open = Object.fromEntries(ROLES.map((role) => [role, areas.filter((area) => may(role, area))]))
    expect(open).toEqual({ owner: areas, editor: ['overview', 'blog'], support: ['overview', 'users', 'messages', 'newsletter'] })
  })

  it('checks the address when there is a list', () => {
    const list = '203.0.113.7, 198.51.100.0/24, 2001:db8::/32'
    for (const good of ['203.0.113.7', '198.51.100.200', '2001:db8:1::5']) expect(addressAllowed(good, list)).toBe(true)
    for (const bad of ['203.0.113.8', '198.51.101.1', '2001:db9::1', 'unknown', '']) expect(addressAllowed(bad, list)).toBe(false)
    expect(addressAllowed('unknown', '')).toBe(true)
    expect(addressAllowed('unknown', ' , ')).toBe(true)
  })

  it('lets nobody in through a mistake in the list', () => {
    const complain = jest.spyOn(console, 'error').mockImplementation(() => undefined)
    for (const list of ['office', '203.0.113.7/99', '203.0.113.7/x', '203.0.113.7/']) expect(addressAllowed('203.0.113.7', list)).toBe(false)
    expect(complain).toHaveBeenCalledTimes(4)
  })
})

it('makes the address of a post from its title', () => {
  expect(slugOf("Don't stop: 5 Übungen für 2027!")).toBe('dont-stop-5-ubungen-fur-2027')
  expect(slugOf('日本')).toBe('')
})
