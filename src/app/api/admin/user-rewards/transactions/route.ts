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

export async function GET() {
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

    // Get recent reward transactions from audit logs
    const { data: transactions, error } = await supabase
      .from('audit_log')
      .select(`
        id,
        user_id,
        action,
        metadata,
        created_at,
        admin:user!audit_log_admin_id_fkey (email)
      `)
      .in('action', ['admin_add_coins', 'admin_remove_coins', 'admin_add_gems', 'admin_remove_gems', 'admin_add_xp', 'admin_remove_xp', 'admin_bulk_add_coins', 'admin_bulk_add_gems', 'admin_bulk_add_xp'])
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) throw error

    const formattedTransactions = transactions?.map(t => {
      const admin = Array.isArray(t.admin) ? t.admin[0] : t.admin
      
      return {
        id: t.id,
        user_id: t.user_id || 'bulk',
        type: t.action.includes('coins') ? 'coins' : t.action.includes('gems') ? 'gems' : 'xp',
        amount: t.action.includes('remove') ? -(t.metadata?.amount || 0) : (t.metadata?.amount || 0),
        reason: t.metadata?.reason || 'No reason provided',
        created_at: t.created_at,
        admin_email: admin?.email || 'Unknown'
      }
    })

    return NextResponse.json({ transactions: formattedTransactions || [] })
  } catch (error) {
    console.error('Error fetching transactions:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
