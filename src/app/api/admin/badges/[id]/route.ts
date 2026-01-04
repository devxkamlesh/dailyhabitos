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
  if (!user) return false
  
  // V2: Check user_admin_role table for admin or super_admin role
  const serviceClient = getServiceClient()
  const { data } = await serviceClient
    .from('user_admin_role')
    .select('role_key')
    .eq('user_id', user.id)
    .in('role_key', ['admin', 'super_admin'])
    .maybeSingle()
  
  return !!data
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = await getSupabase()
    if (!await isAdmin(supabase)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    
    const updateData: any = {}
    if (body.key !== undefined) updateData.key = body.key
    if (body.name !== undefined) updateData.name = body.name
    if (body.description !== undefined) updateData.description = body.description
    if (body.icon !== undefined) updateData.icon = body.icon
    if (body.rarity !== undefined) updateData.rarity = body.rarity
    if (body.category !== undefined) updateData.category = body.category
    if (body.requirement_type !== undefined) updateData.requirement_type = body.requirement_type
    if (body.requirement_value !== undefined) updateData.requirement_value = body.requirement_value
    if (body.xp_reward !== undefined) updateData.xp_reward = body.xp_reward
    if (body.coin_reward !== undefined) updateData.coin_reward = body.coin_reward
    if (body.is_active !== undefined) updateData.is_active = body.is_active
    if (body.sort_order !== undefined) updateData.sort_order = body.sort_order
    
    // Update criteria JSON if requirement changed
    if (body.requirement_type !== undefined || body.requirement_value !== undefined) {
      updateData.criteria = { 
        type: body.requirement_type, 
        value: body.requirement_value 
      }
    }

    const serviceClient = getServiceClient()
    const { data, error } = await serviceClient
      .from('achievement_definition')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Badge update error:', error)
      throw error
    }
    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error('Admin badges PATCH error:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = await getSupabase()
    if (!await isAdmin(supabase)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    
    const serviceClient = getServiceClient()
    
    // First delete any user achievements for this badge
    const { data: badge } = await serviceClient
      .from('achievement_definition')
      .select('key')
      .eq('id', id)
      .single()
    
    if (badge?.key) {
      await serviceClient
        .from('user_achievement')
        .delete()
        .eq('achievement_key', badge.key)
    }
    
    // Then delete the badge
    const { error } = await serviceClient
      .from('achievement_definition')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Badge delete error:', error)
      throw error
    }
    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Admin badges DELETE error:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
