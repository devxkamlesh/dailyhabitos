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
    const { data, error } = await supabase
      .from('user_profile')
      .select('onboarding_completed, tutorial_completed, onboarding_completed_at, tutorial_completed_at, onboarding_version')
      .eq('user_id', user.id)
      .single()

    if (error) {
      console.error('Error fetching onboarding status:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch onboarding status' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: data || {
        onboarding_completed: false,
        tutorial_completed: false,
        onboarding_completed_at: null,
        tutorial_completed_at: null,
        onboarding_version: null,
      },
    })
  } catch (error) {
    console.error('Onboarding status error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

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
    const { type } = body // 'onboarding' or 'tutorial'

    const updateData: any = {}
    
    if (type === 'onboarding') {
      updateData.onboarding_completed = true
      updateData.onboarding_completed_at = new Date().toISOString()
      updateData.onboarding_version = '1.0'
    } else if (type === 'tutorial') {
      updateData.tutorial_completed = true
      updateData.tutorial_completed_at = new Date().toISOString()
      updateData.onboarding_completed = true
      updateData.onboarding_completed_at = new Date().toISOString()
      updateData.onboarding_version = '1.0'
    }

    const { data, error } = await supabase
      .from('user_profile')
      .update(updateData)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) {
      console.error('Error updating onboarding status:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to update onboarding status' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data,
    })
  } catch (error) {
    console.error('Onboarding update error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
