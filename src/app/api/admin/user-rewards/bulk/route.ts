import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Check if user is admin
  const { data: profile } = await supabase
    .from('user')
    .select('is_admin')
    .eq('id', user.id)
    .single()

  if (!profile?.is_admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { type, amount, reason, filter } = body

    if (!type || !amount || !reason || !filter) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (!['coins', 'gems', 'xp'].includes(type)) {
      return NextResponse.json({ error: 'Invalid reward type' }, { status: 400 })
    }

    // Build query based on filter
    let query = supabase.from('user').select('id')

    if (filter === 'active') {
      // Users who logged in within last 7 days
      const sevenDaysAgo = new Date()
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
      query = query.gte('last_login', sevenDaysAgo.toISOString())
    } else if (filter === 'premium') {
      // Users with active subscriptions
      query = query.not('subscription_plan', 'is', null)
    }

    const { data: users, error: usersError } = await query

    if (usersError) throw usersError

    if (!users || users.length === 0) {
      return NextResponse.json({ error: 'No users match the filter' }, { status: 400 })
    }

    // Update all users' balances
    const userIds = users.map(u => u.id)

    // Get current balances
    const { data: balances, error: balancesError } = await supabase
      .from('reward_balance')
      .select('*')
      .in('user_id', userIds)

    if (balancesError) throw balancesError

    // Update each balance
    const updates = balances?.map(balance => ({
      user_id: balance.user_id,
      [type]: Math.max(0, balance[type] + amount),
      updated_at: new Date().toISOString()
    }))

    if (updates && updates.length > 0) {
      const { error: updateError } = await supabase
        .from('reward_balance')
        .upsert(updates)

      if (updateError) throw updateError
    }

    // Log bulk operation
    await supabase.from('audit_log').insert({
      admin_id: user.id,
      action: `admin_bulk_add_${type}`,
      metadata: {
        amount,
        reason,
        filter,
        affected_users: users.length
      }
    })

    return NextResponse.json({
      success: true,
      affected_users: users.length
    })
  } catch (error) {
    console.error('Error performing bulk operation:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
