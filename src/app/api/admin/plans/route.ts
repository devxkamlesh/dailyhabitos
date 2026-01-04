import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = createServiceClient()
    
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const { data: plans, error } = await serviceClient
      .from('subscription_plan')
      .select('*')
      .order('sort_order', { ascending: true })

    if (error) {
      console.error('Error fetching plans:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: plans || [] })
  } catch (error) {
    console.error('Plans GET error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch plans' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = createServiceClient()
    
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { key, name, description, price_monthly, price_yearly, currency, features, limits, is_active, is_featured, sort_order } = body

    if (!key || !name) {
      return NextResponse.json({ success: false, error: 'Key and name are required' }, { status: 400 })
    }

    const { data: plan, error } = await serviceClient
      .from('subscription_plan')
      .insert({
        key,
        name,
        description: description || null,
        price_monthly: price_monthly || 0,
        price_yearly: price_yearly || 0,
        currency: currency || 'INR',
        features: features || {},
        limits: limits || {},
        is_active: is_active !== false,
        is_featured: is_featured || false,
        sort_order: sort_order || 0,
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating plan:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: plan }, { status: 201 })
  } catch (error) {
    console.error('Plans POST error:', error)
    return NextResponse.json({ success: false, error: 'Failed to create plan' }, { status: 500 })
  }
}
