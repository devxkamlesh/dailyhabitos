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
    const { user_id, type, amount, reason } = body

    if (!user_id || !type || !amount || !reason) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (!['coins', 'gems', 'xp'].includes(type)) {
      return NextResponse.json({ error: 'Invalid reward type' }, { status: 400 })
    }

    // Update reward balance
    const { data: balance, error: balanceError } = await supabase
      .from('reward_balance')
      .select('*')
      .eq('user_id', user_id)
      .single()

    if (balanceError || !balance) {
      return NextResponse.json({ error: 'User balance not found' }, { status: 404 })
    }

    const newValue = Math.max(0, balance[type] + amount)

    const { error: updateError } = await supabase
      .from('reward_balance')
      .update({ [type]: newValue, updated_at: new Date().toISOString() })
      .eq('user_id', user_id)

    if (updateError) throw updateError

    // Log the action in audit log
    await supabase.from('audit_log').insert({
      user_id,
      admin_id: user.id,
      action: amount > 0 ? `admin_add_${type}` : `admin_remove_${type}`,
      metadata: { amount: Math.abs(amount), reason, old_value: balance[type], new_value: newValue }
    })

    return NextResponse.json({ success: true, new_value: newValue })
  } catch (error) {
    console.error('Error adjusting rewards:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
