import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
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
    // Get recent reward transactions from audit logs
    const { data: transactions, error } = await supabase
      .from('audit_log')
      .select(`
        id,
        user_id,
        action,
        metadata,
        created_at,
        admin:admin_id (email)
      `)
      .in('action', ['admin_add_coins', 'admin_remove_coins', 'admin_add_gems', 'admin_remove_gems', 'admin_add_xp', 'admin_remove_xp'])
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) throw error

    const formattedTransactions = transactions?.map(t => ({
      id: t.id,
      user_id: t.user_id,
      type: t.action.includes('coins') ? 'coins' : t.action.includes('gems') ? 'gems' : 'xp',
      amount: t.action.includes('remove') ? -(t.metadata?.amount || 0) : (t.metadata?.amount || 0),
      reason: t.metadata?.reason || 'No reason provided',
      created_at: t.created_at,
      admin_email: t.admin?.email || 'Unknown'
    }))

    return NextResponse.json({ transactions: formattedTransactions || [] })
  } catch (error) {
    console.error('Error fetching transactions:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
