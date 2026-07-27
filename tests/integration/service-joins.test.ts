/**
 * Integration tests for the service-layer queries that replaced PostgREST embeds.
 *
 * WHY THESE EXIST
 * The adapter in src/lib/db/postgrest.ts has no join planner, so it rejects
 * `select('*, other(*)')`. Every one of those call sites was rewritten as explicit SQL
 * that rebuilds the nested object the embed used to return. Rows are loosely typed, so
 * TypeScript cannot tell you when `row.badge` comes back undefined — the compiler is
 * happy either way and the page just renders blank. Only a test against the real
 * database catches it.
 *
 * These assert the SHAPE, not the business logic: that the nested key exists, is an
 * object rather than an array (or an array where the caller indexes one), and carries
 * the columns the callers read.
 *
 * Run with: npx jest tests/integration/service-joins
 */

import { config } from 'dotenv'
import { randomBytes } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals'

config({ path: '.env.local' })

import { getPool, query, queryOne } from '@/lib/db/pg'
import { deleteAuthUser, signUp } from '@/lib/auth/service'
import { adminService } from '@/lib/services/admin-service'
import { badgeService } from '@/lib/services/badge-service'
import { rewardService } from '@/lib/services/reward-service'
import { profileService } from '@/lib/services/profile-service'
import { shopService } from '@/lib/services/shop-service'

const suffix = randomBytes(4).toString('hex')

/** A seeded achievement, so the join has something real to resolve against. */
const ACHIEVEMENT_KEY = 'streak_7'

let userId = ''
let shopItemId = ''

jest.setTimeout(120_000)

beforeAll(async () => {
  const created = await signUp({
    email: `joins-${suffix}@example.invalid`,
    password: 'a-long-enough-password',
    fullName: 'Joins Test',
  })
  if (!created.data) throw new Error(`setup failed: ${created.error}`)
  userId = created.data.user.id

  await query(
    `INSERT INTO user_achievement (user_id, achievement_key, is_featured, display_order)
     VALUES ($1, $2, true, 1)
     ON CONFLICT (user_id, achievement_key) DO NOTHING`,
    [userId, ACHIEVEMENT_KEY]
  )

  const item = await queryOne<{ id: string }>(
    `SELECT id FROM shop_item WHERE is_active = true ORDER BY sort_order LIMIT 1`
  )
  if (!item) throw new Error('no shop_item seeded, cannot test the inventory join')
  shopItemId = item.id

  await query(
    `INSERT INTO user_inventory (user_id, item_id, quantity, is_equipped)
     VALUES ($1, $2, 2, true)
     ON CONFLICT (user_id, item_id) DO NOTHING`,
    [userId, shopItemId]
  )
})

afterAll(async () => {
  if (userId) await deleteAuthUser(userId).catch(() => undefined)
  await getPool().end()
})

describe('user_achievement joined to achievement_definition', () => {
  it('nests the definition under `badge` for badgeService.getUserBadges', async () => {
    const result = await badgeService.getUserBadges(userId)

    expect(result.success).toBe(true)
    const row = result.data!.find((b) => b.badge_id === ACHIEVEMENT_KEY)
    expect(row).toBeDefined()

    // `row.badge.name` is what the badge grid reads. An array here, or a missing key,
    // renders an empty card with no error anywhere.
    expect(row!.badge).toBeDefined()
    expect(Array.isArray(row!.badge)).toBe(false)
    expect(row!.badge!.name).toBe('Week Warrior')
    expect(row!.badge!.rarity).toBe('common')
  })

  it('nests the definition under `badge` for badgeService.getFeaturedBadges', async () => {
    const result = await badgeService.getFeaturedBadges(userId)

    expect(result.success).toBe(true)
    const row = result.data!.find((b) => b.badge_id === ACHIEVEMENT_KEY)
    expect(row).toBeDefined()
    expect(row!.badge!.name).toBe('Week Warrior')
  })

  it('nests the definition under `achievement` for rewardService.getUserBadges', async () => {
    const result = await rewardService.getUserBadges(userId)

    expect(result.success).toBe(true)
    const row = result.data!.find((a) => a.achievement?.name === 'Week Warrior')

    // Different key from badgeService — `achievement`, not `badge` — because the two
    // services aliased the same embed differently and their callers followed.
    expect(row).toBeDefined()
    expect(Array.isArray(row!.achievement)).toBe(false)
  })

  it('populates name, icon and category for profileService.getFeaturedBadges', async () => {
    const result = await profileService.getFeaturedBadges(userId)

    expect(result.success).toBe(true)
    const row = result.data!.find((a) => a.achievement_key === ACHIEVEMENT_KEY)
    expect(row).toBeDefined()

    // The old code guarded on Array.isArray(item.achievement), which never matched a
    // to-one embed, so every badge came back with empty strings. Blank, not broken,
    // which is why it survived.
    expect(row!.achievement).toEqual({ name: 'Week Warrior', icon: 'flame', category: 'streak' })
  })
})

describe('user_admin_role joined to admin_role', () => {
  it('resolves permissions across the join, and honours a live expiry', async () => {
    await query(
      // Unique is (user_id, role_key), not user_id: this schema lets one account hold
      // several admin roles at once.
      `INSERT INTO user_admin_role (user_id, role_key, expires_at)
       VALUES ($1, 'admin', NULL)
       ON CONFLICT (user_id, role_key) DO UPDATE SET expires_at = NULL`,
      [userId]
    )

    const result = await adminService.getAdminDetails(userId)

    expect(result.success).toBe(true)
    expect(result.data!.role).toBe('admin')
    // Permissions come from admin_role.permissions across the join. An empty array here
    // would deny every admin action while still reporting success.
    expect(result.data!.permissions).toEqual(['users', 'content', 'billing', 'support'])
  })

  it('treats an expired role as no role', async () => {
    await query(
      `UPDATE user_admin_role SET expires_at = NOW() - INTERVAL '1 day' WHERE user_id = $1`,
      [userId]
    )

    const result = await adminService.getAdminDetails(userId)

    expect(result.success).toBe(false)
    expect(result.error).toBe('Not an admin')
  })
})

describe('user_inventory joined to shop_item', () => {
  it('nests the item under `item` for shopService.getInventory', async () => {
    const result = await shopService.getInventory(userId)

    expect(result.success).toBe(true)
    const row = result.data!.find((i) => i.item_id === shopItemId)
    expect(row).toBeDefined()
    expect(Array.isArray(row!.item)).toBe(false)
    expect(row!.item!.id).toBe(shopItemId)
    expect(typeof row!.item!.name).toBe('string')
  })

  it('nests the item under `item` for shopService.getEquippedItems', async () => {
    const result = await shopService.getEquippedItems(userId)

    expect(result.success).toBe(true)
    const row = result.data!.find((i) => i.item_id === shopItemId)
    expect(row).toBeDefined()
    expect(row!.item!.id).toBe(shopItemId)
  })

  it('scopes the inventory to the owner', async () => {
    // The join helper takes userId as a required parameter rather than an option.
    // dhos_app holds BYPASSRLS, so this filter is the only thing between users.
    const other = await shopService.getInventory(randomUuid())

    expect(other.success).toBe(true)
    expect(other.data).toEqual([])
  })
})

describe('user joined to user_profile', () => {
  it('merges the profile into adminService.getUserDetails', async () => {
    const result = await adminService.getUserDetails(userId)

    expect(result.success).toBe(true)
    // full_name comes from user_profile.display_name across the join. Losing the join
    // would leave it null and the admin user drawer blank.
    expect(result.data!.id).toBe(userId)
    expect(result.data!.full_name).toBe('Joins Test')
    expect(result.data!.plan).toBe('free')
  })

  it('returns the profile and the habit count from adminService.getUsers', async () => {
    const result = await adminService.getUsers(1, 100, { search: `joins-${suffix}` })

    expect(result.success).toBe(true)
    expect(result.data!.total).toBe(1)

    const row = result.data!.data[0]
    expect(row.id).toBe(userId)
    expect(row.full_name).toBe('Joins Test')
    // habit(count) became a lateral count; a new account has none.
    expect(row.habits_count).toBe(0)
  })

  it('counts past the page size rather than counting the page', async () => {
    const result = await adminService.getUsers(1, 1)

    expect(result.success).toBe(true)
    expect(result.data!.data.length).toBeLessThanOrEqual(1)
    // The separate count query is what makes pagination work; counting the LIMITed
    // result would report a single page forever.
    expect(result.data!.total).toBeGreaterThanOrEqual(1)
  })
})

function randomUuid(): string {
  const hex = randomBytes(16)
  hex[6] = (hex[6] & 0x0f) | 0x40
  hex[8] = (hex[8] & 0x3f) | 0x80
  const s = hex.toString('hex')
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`
}
