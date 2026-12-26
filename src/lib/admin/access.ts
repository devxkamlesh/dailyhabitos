/** Decides who gets into the admin area. Pages and routes both ask here. Server only. */

import { BlockList, isIP } from 'node:net'
import { hasTwoStep } from '@/lib/auth/two-step'
import { queryOne } from '@/lib/db/pg'
import { addressOf } from '@/lib/middleware/rate-limit'
import { may, type Area, type Role } from './roles'

export interface Admin {
  id: string
  role: Role
  /** For the log. Null when the server in front did not say. */
  ip: string | null
}

export type Refusal = 'not-admin' | 'two-step' | 'address' | 'role'

export async function checkAdmin(accountId: string, headers: Headers, area: Area): Promise<Admin | Refusal> {
  const row = await queryOne<{ role: Role }>('select role from admin where account_id = $1', [accountId])
  if (!row) return 'not-admin'
  const address = addressOf(headers)
  if (!addressAllowed(address)) return 'address'
  // Admins can see other people's data, so a password alone is not enough.
  if (!(await hasTwoStep(accountId))) return 'two-step'
  if (!may(row.role, area)) return 'role'
  return { id: accountId, role: row.role, ip: isIP(address) ? address : null }
}

/** `list` holds addresses and ranges, such as "203.0.113.7, 2001:db8::/32". An empty list allows everyone. */
export function addressAllowed(address: string, list = process.env.ADMIN_IP_ALLOWLIST): boolean {
  const entries = (list ?? '').split(',').map((entry) => entry.trim()).filter(Boolean)
  if (!entries.length) return true
  const allowed = new BlockList()
  for (const entry of entries) {
    const [ip, bits] = entry.split('/')
    const family = isIP(ip) === 6 ? 'ipv6' : 'ipv4'
    try {
      if (bits === undefined) allowed.addAddress(ip, family)
      else allowed.addSubnet(ip, /^\d+$/.test(bits) ? Number(bits) : NaN, family)
    } catch {
      console.error(`[admin] "${entry}" in ADMIN_IP_ALLOWLIST is not an address, so it lets nobody in.`)
    }
  }
  const version = isIP(address)
  return version !== 0 && allowed.check(address, version === 6 ? 'ipv6' : 'ipv4')
}
