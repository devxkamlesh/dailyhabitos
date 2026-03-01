import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // Call database function to get icon inventory
    const { data, error } = await supabase.rpc('get_user_icon_inventory', {
      p_user_id: user.id,
    })

    if (error) {
      console.error('Error fetching icon inventory:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch icon inventory' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: data || { default: [], unlocked: [], locked: [] },
    })
  } catch (error) {
    console.error('Icon inventory error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
