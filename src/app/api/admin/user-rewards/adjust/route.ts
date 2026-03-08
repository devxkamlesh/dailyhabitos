import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createClient as createServerClient } from '@/lib/supabase/server'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

export async function POST(request: Request) {
  try {
    // Auth check
    const authClient = await createServerClient()
    const { data: { user } } = await authClient.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = getServiceClient()

    // Admin role check
    const { data: role } = await supabase
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .or('expires_at.is.null,expires_at.gt.now()')
      .single()
    
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { user_id, type, amount, reason } = body

    if (!user_id || !type || !amount || !reason) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (!['coins', 'gems', 'xp'].includes(type)) {
      return NextResponse.json({ error: 'Invalid reward type' }, { status: 400 })
    }

    // Get current balance
    const { data: balance, error: balanceError } = await supabase
      .from('reward_balance')
      .select('*')
      .eq('user_id', user_id)
      .single()

    if (balanceError || !balance) {
      return NextResponse.json({ error: 'User balance not found' }, { status: 404 })
    }

    const newValue = Math.max(0, balance[type] + amount)

    // Update reward balance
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
