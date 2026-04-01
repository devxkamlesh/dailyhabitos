import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// GET /api/api-playground/history - Get request history
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get history (last 100)
    const { data: history, error: historyError } = await supabase
      .from('api_playground_history')
      .select('*')
      .eq('user_id', user.id)
      .order('executed_at', { ascending: false })
      .limit(100)

    if (historyError) {
      console.error('Error fetching history:', historyError)
      return NextResponse.json({ error: 'Failed to fetch history' }, { status: 500 })
    }

    return NextResponse.json({ history: history || [] })
  } catch (error) {
    console.error('Error in GET /api/api-playground/history:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/api-playground/history - Add to history
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { method, url, status_code, response_time } = body

    if (!method || !url) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Add to history
    const { data: historyItem, error: createError } = await supabase
      .from('api_playground_history')
      .insert({
        user_id: user.id,
        method,
        url,
        status_code: status_code || null,
        response_time: response_time || null
      })
      .select()
      .single()

    if (createError) {
      console.error('Error creating history item:', createError)
      return NextResponse.json({ error: 'Failed to create history item' }, { status: 500 })
    }

    return NextResponse.json({ history: historyItem }, { status: 201 })
  } catch (error) {
    console.error('Error in POST /api/api-playground/history:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE /api/api-playground/history - Clear history
export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Delete all history for user
    const { error: deleteError } = await supabase
      .from('api_playground_history')
      .delete()
      .eq('user_id', user.id)

    if (deleteError) {
      console.error('Error deleting history:', deleteError)
      return NextResponse.json({ error: 'Failed to delete history' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error in DELETE /api/api-playground/history:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
