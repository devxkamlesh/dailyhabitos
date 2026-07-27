export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db/server'

export async function GET() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // Call database function to get shop items with purchase status
    const { data, error } = await supabase.rpc('get_shop_items', {
      p_user_id: user.id,
    })

    if (error) {
      console.error('Error fetching shop items:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch shop items' },
        { status: 500 }
      )
    }

    // The RPC function returns the data directly as a JSONB object
    const shopData = data || { items: [], user_balance: { coins: 0, gems: 0 } }

    return NextResponse.json({
      success: true,
      data: shopData,
    })
  } catch (error) {
    console.error('Shop items error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
