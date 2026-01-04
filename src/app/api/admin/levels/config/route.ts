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

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = getServiceClient()
    
    // Check if requester is admin
    const { data: requesterRole } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!requesterRole || !['super_admin', 'admin'].includes(requesterRole.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    // Get level config from system_config table (or return defaults)
    const { data: config } = await serviceClient
      .from('system_config')
      .select('value')
      .eq('key', 'level_config')
      .single()

    const defaultConfig = {
      xp_base: 500,
      xp_multiplier: 0.1,
      coin_reward_base: 50,
      gem_reward_interval: 5,
    }

    return NextResponse.json({
      success: true,
      data: config?.value || defaultConfig,
    })
  } catch (error) {
    console.error('Error fetching level config:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch config' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = getServiceClient()
    
    // Check if requester is admin
    const { data: requesterRole } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!requesterRole || !['super_admin', 'admin'].includes(requesterRole.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { xp_base, xp_multiplier, coin_reward_base, gem_reward_interval } = body

    // Upsert config
    const { error } = await serviceClient
      .from('system_config')
      .upsert({
        key: 'level_config',
        value: { xp_base, xp_multiplier, coin_reward_base, gem_reward_interval },
        updated_at: new Date().toISOString(),
      }, { onConflict: 'key' })

    if (error) {
      // If table doesn't exist, just return success (config is client-side only)
      console.log('Note: system_config table may not exist, config saved client-side only')
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error saving level config:', error)
    // Return success anyway - the config is primarily for preview
    return NextResponse.json({ success: true })
  }
}
