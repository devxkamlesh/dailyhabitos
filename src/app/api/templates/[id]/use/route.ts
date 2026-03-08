import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id } = await params
    const body = await request.json()
    const customizations = body.customizations || {}

    // Get template
    const { data: template, error: templateError } = await supabase
      .from('habit_template')
      .select('*')
      .eq('id', id)
      .eq('is_active', true)
      .single()

    if (templateError || !template) {
      return NextResponse.json(
        { success: false, error: 'Template not found' },
        { status: 404 }
      )
    }

    // Create habit from template
    const habitData = {
      user_id: user.id,
      name: customizations.name || template.name,
      description: customizations.description || template.description,
      category: customizations.category || template.category,
      type: template.type,
      target_value: customizations.target_value ?? template.target_value,
      target_unit: customizations.target_unit || template.target_unit,
      icon: customizations.icon || template.icon,
      frequency: customizations.frequency || template.frequency || 'daily',
      xp_reward: template.xp_reward || 10,
      is_time_based: template.is_time_based || false,
      start_time: customizations.start_time || template.start_time,
      end_time: customizations.end_time || template.end_time,
    }

    const { data: habit, error: habitError } = await supabase
      .from('habit')
      .insert(habitData)
      .select()
      .single()

    if (habitError) {
      console.error('Error creating habit from template:', habitError)
      return NextResponse.json(
        { success: false, error: 'Failed to create habit' },
        { status: 500 }
      )
    }

    // Increment template usage count
    await supabase.rpc('increment_template_usage', { template_id: id })

    return NextResponse.json({
      success: true,
      data: habit,
    })
  } catch (error) {
    console.error('Template use error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
