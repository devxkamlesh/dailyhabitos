export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db/server'

export async function POST(request: Request) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { item_id } = body

    if (!item_id) {
      return NextResponse.json(
        { success: false, error: 'Item ID is required' },
        { status: 400 }
      )
    }

    // Call database function to process purchase
    const { data, error } = await supabase.rpc('purchase_shop_item', {
      p_user_id: user.id,
      p_item_id: item_id,
    })

    if (error) {
      console.error('Purchase error:', error)
      
      // Handle specific error messages
      if (error.message.includes('already own')) {
        return NextResponse.json(
          { success: false, error: 'You already own this item' },
          { status: 400 }
        )
      }
      
      if (error.message.includes('Insufficient coins')) {
        const match = error.message.match(/Need (\d+), have (\d+)/)
        if (match) {
          const required = parseInt(match[1])
          const current = parseInt(match[2])
          return NextResponse.json(
            {
              success: false,
              error: `Insufficient coins. You need ${required} coins but have ${current}.`,
              required,
              current,
              shortage: required - current,
            },
            { status: 400 }
          )
        }
        return NextResponse.json(
          { success: false, error: error.message },
          { status: 400 }
        )
      }

      if (error.message.includes('not found') || error.message.includes('unavailable')) {
        return NextResponse.json(
          { success: false, error: 'Item not found or unavailable' },
          { status: 404 }
        )
      }

      return NextResponse.json(
        { success: false, error: 'Failed to complete purchase' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data,
    })
  } catch (error) {
    console.error('Purchase error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
