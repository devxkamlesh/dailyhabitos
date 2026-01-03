import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

async function getSupabase() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } }
  )
}

// Service client bypasses RLS
function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

async function isAdmin(supabase: any) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { isAdmin: false, userId: null }
  
  // Use service client to check admin role (bypasses RLS)
  const serviceClient = getServiceClient()
  
  // V2: Check user_admin_role table for admin or super_admin role
  const { data } = await serviceClient
    .from('user_admin_role')
    .select('role_key')
    .eq('user_id', user.id)
    .in('role_key', ['admin', 'super_admin'])
    .maybeSingle()
  
  const hasAdminRole = !!data
  return { isAdmin: hasAdminRole, userId: user.id }
}

export async function GET() {
  try {
    const supabase = await getSupabase()
    const { isAdmin: hasAdmin } = await isAdmin(supabase)
    
    if (!hasAdmin) {
      return NextResponse.json({ success: false, error: 'Unauthorized - Admin role required' }, { status: 401 })
    }

    // Use service client to bypass RLS
    const serviceClient = getServiceClient()
    const { data, error } = await serviceClient
      .from('achievement_definition')
      .select('*')
      .order('sort_order', { ascending: true })

    if (error) {
      console.error('Badges fetch error:', error)
      throw error
    }
    
    return NextResponse.json({ success: true, data: data || [] })
  } catch (error: any) {
    console.error('Admin badges GET error:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await getSupabase()
    const { isAdmin: hasAdmin } = await isAdmin(supabase)
    
    if (!hasAdmin) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    
    // Use service client to bypass RLS
    const serviceClient = getServiceClient()
    const { data, error } = await serviceClient
      .from('achievement_definition')
      .insert({
        key: body.key,
        name: body.name,
        description: body.description,
        icon: body.icon,
        rarity: body.rarity || 'common',
        category: body.category,
        requirement_type: body.requirement_type,
        requirement_value: body.requirement_value,
        criteria: { type: body.requirement_type, value: body.requirement_value },
        xp_reward: body.xp_reward || 0,
        coin_reward: body.coin_reward || 0,
        is_active: body.is_active ?? true,
        sort_order: body.sort_order ?? 0,
      })
      .select()
      .single()

    if (error) {
      console.error('Badge create error:', error)
      throw error
    }
    
    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error('Admin badges POST error:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
