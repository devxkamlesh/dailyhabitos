/**
 * Bulk Actions API for User Hub
 * POST /api/admin/user-hub/bulk - Execute bulk actions on users
 */

import { NextRequest, NextResponse } from 'next/server'
import { validateAdminAuth } from '@/lib/middleware/admin-auth'
import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

const bulkActionSchema = z.object({
  action: z.enum([
    'assign_tags',
    'remove_tags', 
    'give_xp',
    'give_coins',
    'send_notification',
    'export_csv'
  ]),
  user_ids: z.array(z.string().uuid()).min(1).max(500),
  params: z.record(z.any()).optional(),
})

export async function POST(request: NextRequest) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success || !authResult.context) {
    return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
  }

  try {
    const body = await request.json()
    const validation = bulkActionSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json({ success: false, error: validation.error.errors[0].message }, { status: 400 })
    }

    const { action, user_ids, params } = validation.data
    const adminId = authResult.context.userId
    const supabase = getServiceClient()

    let result: any = { affected: 0 }

    switch (action) {
      case 'assign_tags': {
        const tagIds = params?.tag_ids as string[]
        if (!tagIds || tagIds.length === 0) {
          return NextResponse.json({ success: false, error: 'No tags specified' }, { status: 400 })
        }

        // Create assignments for each user-tag combination
        const assignments = []
        for (const userId of user_ids) {
          for (const tagId of tagIds) {
            assignments.push({
              user_id: userId,
              tag_id: tagId,
              assigned_by: adminId,
              assigned_at: new Date().toISOString(),
              note: params?.note || `Bulk assigned by admin`,
            })
          }
        }

        const { error } = await supabase
          .from('user_custom_tag')
          .upsert(assignments, { onConflict: 'user_id,tag_id' })

        if (error) throw error
        result = { affected: user_ids.length, tags_assigned: tagIds.length }
        break
      }

      case 'remove_tags': {
        const tagIds = params?.tag_ids as string[]
        if (!tagIds || tagIds.length === 0) {
          return NextResponse.json({ success: false, error: 'No tags specified' }, { status: 400 })
        }

        const { error } = await supabase
          .from('user_custom_tag')
          .delete()
          .in('user_id', user_ids)
          .in('tag_id', tagIds)

        if (error) throw error
        result = { affected: user_ids.length, tags_removed: tagIds.length }
        break
      }

      case 'give_xp': {
        const amount = params?.amount as number
        if (!amount || amount <= 0 || amount > 10000) {
          return NextResponse.json({ success: false, error: 'Invalid XP amount (1-10000)' }, { status: 400 })
        }

        // Update XP for each user
        for (const userId of user_ids) {
          await supabase.rpc('add_user_xp', { p_user_id: userId, p_amount: amount })
        }
        result = { affected: user_ids.length, xp_given: amount }
        break
      }

      case 'give_coins': {
        const amount = params?.amount as number
        if (!amount || amount <= 0 || amount > 10000) {
          return NextResponse.json({ success: false, error: 'Invalid coin amount (1-10000)' }, { status: 400 })
        }

        // Update coins for each user individually
        for (const userId of user_ids) {
          // Get current balance
          const { data: balance } = await supabase
            .from('reward_balance')
            .select('coins')
            .eq('user_id', userId)
            .single()

          if (balance) {
            await supabase
              .from('reward_balance')
              .update({ coins: (balance.coins || 0) + amount })
              .eq('user_id', userId)
          } else {
            // Create balance if doesn't exist
            await supabase
              .from('reward_balance')
              .insert({ user_id: userId, coins: amount, xp: 0, total_xp: 0 })
          }
        }

        result = { affected: user_ids.length, coins_given: amount }
        break
      }

      case 'send_notification': {
        const title = params?.title as string
        const message = params?.message as string
        if (!title || !message) {
          return NextResponse.json({ success: false, error: 'Title and message required' }, { status: 400 })
        }

        // Create notifications for each user
        const notifications = user_ids.map(userId => ({
          user_id: userId,
          type: 'admin_message',
          title,
          message,
          is_read: false,
          created_at: new Date().toISOString(),
        }))

        const { error } = await supabase
          .from('notification')
          .insert(notifications)

        if (error) throw error
        result = { affected: user_ids.length, notifications_sent: user_ids.length }
        break
      }

      case 'export_csv': {
        // Fetch full user data for export
        const { data: users, error } = await supabase
          .from('user')
          .select(`
            id,
            email,
            created_at,
            user_profile (username, display_name)
          `)
          .in('id', user_ids)

        if (error) throw error

        // Get subscriptions
        const { data: subs } = await supabase
          .from('user_subscription')
          .select('user_id, plan_key')
          .in('user_id', user_ids)
          .eq('status', 'active')

        const subMap = new Map((subs || []).map(s => [s.user_id, s.plan_key]))

        // Format as CSV
        const csvRows = ['id,email,username,display_name,plan,created_at']
        for (const user of (users || [])) {
          const profile = Array.isArray(user.user_profile) ? user.user_profile[0] : user.user_profile
          csvRows.push([
            user.id,
            user.email,
            profile?.username || '',
            profile?.display_name || '',
            subMap.get(user.id) || 'free',
            user.created_at,
          ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
        }

        result = { 
          affected: user_ids.length, 
          csv: csvRows.join('\n'),
          filename: `users_export_${new Date().toISOString().split('T')[0]}.csv`
        }
        break
      }
    }

    // Log the bulk action (ignore errors if table doesn't exist)
    try {
      await supabase.from('admin_audit_log').insert({
        admin_id: adminId,
        action: `bulk_${action}`,
        target_type: 'users',
        target_count: user_ids.length,
        details: { action, params, result },
        created_at: new Date().toISOString(),
      })
    } catch {
      // Ignore if audit log table doesn't exist
    }

    return NextResponse.json({ success: true, data: result })
  } catch (error) {
    console.error('Bulk action error:', error)
    return NextResponse.json({ success: false, error: 'Failed to execute bulk action' }, { status: 500 })
  }
}
