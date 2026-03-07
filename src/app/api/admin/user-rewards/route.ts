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
    // Get all users with their reward balances
    const { data: users, error } = await supabase
      .from('user')
      .select(`
        id,
        email,
        username,
        created_at,
        reward_balance (
          coins,
          gems,
          xp,
          level
        )
      `)
      .order('created_at', { ascending: false })

    if (error) throw error

    const formattedUsers = users?.map(u => ({
      user_id: u.id,
      email: u.email,
      username: u.username,
      coins: u.reward_balance?.[0]?.coins || 0,
      gems: u.reward_balance?.[0]?.gems || 0,
      xp: u.reward_balance?.[0]?.xp || 0,
      level: u.reward_balance?.[0]?.level || 1,
      created_at: u.created_at
    }))

    return NextResponse.json({ users: formattedUsers })
  } catch (error) {
    console.error('Error fetching user rewards:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
