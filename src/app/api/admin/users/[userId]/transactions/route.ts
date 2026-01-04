import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

export const dynamic = 'force-dynamic'

function getServiceClient() {
  return createSupabaseClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = getServiceClient()
    
    // Check admin role
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    // Get optional currency filter from query params
    const { searchParams } = new URL(request.url)
    const currencyFilter = searchParams.get('currency')

    // Fetch reward transactions
    let query = serviceClient
      .from('reward_transaction')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100)

    if (currencyFilter && ['xp', 'coins', 'gems'].includes(currencyFilter)) {
      query = query.eq('currency', currencyFilter)
    }

    const { data: transactions, error: transactionsError } = await query

    if (transactionsError) {
      console.error('Error fetching transactions:', transactionsError)
      return NextResponse.json({ success: false, error: transactionsError.message }, { status: 500 })
    }

    // Transform transactions
    const transformedTransactions = (transactions || []).map(tx => ({
      id: tx.id,
      currency: tx.currency,
      amount: tx.amount,
      balance_after: tx.balance_after,
      source_type: tx.source_type,
      description: tx.description,
      created_at: tx.created_at,
    }))

    return NextResponse.json({
      success: true,
      data: transformedTransactions,
    })
  } catch (error) {
    console.error('Error fetching user transactions:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch transactions' }, { status: 500 })
  }
}
