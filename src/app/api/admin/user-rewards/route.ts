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

    // Get all users with their profiles and reward balances
    const { data: users, error } = await supabase
      .from('user')
      .select(`
        id,
        email,
        created_at,
        user_profile (
          username
        ),
        reward_balance (
          coins,
          gems,
          xp,
          level
        )
      `)
      .order('created_at', { ascending: false })

    if (error) throw error

    const formattedUsers = users?.map(u => {
      const profile = Array.isArray(u.user_profile) ? u.user_profile[0] : u.user_profile
      const balance = Array.isArray(u.reward_balance) ? u.reward_balance[0] : u.reward_balance
      
      return {
        user_id: u.id,
        email: u.email,
        username: profile?.username || null,
        coins: balance?.coins || 0,
        gems: balance?.gems || 0,
        xp: balance?.xp || 0,
        level: balance?.level || 1,
        created_at: u.created_at
      }
    })

    return NextResponse.json({ users: formattedUsers || [] })
  } catch (error) {
    console.error('Error fetching user rewards:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
